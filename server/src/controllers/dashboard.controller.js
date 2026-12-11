import Group from "../models/group.model.js";
import Expense from "../models/expense.model.js";
import Settlement from "../models/settlement.model.js";
import {calculateBalances} from "../services/balance.service.js";
import {simplifyDebts} from "../services/settlement.service.js";
import {groupBy} from "../utils/groupBy.js";

export const getDashboard = async (req, res) => {
    const userId = String(req.user._id);

    const groups = await Group.find({"members.user": req.user._id}).select("name members").lean();

    const groupIds = groups.map((group) => group._id);

    const [expenses, settlements, recentExpenses] = await Promise.all([
        Expense.find({
            group: { $in: groupIds }
        }).select("group paidBy amount splits.user splits.amount category expenseDate").lean(),

        Settlement.find({
            group: { $in: groupIds }
        }).select("group paidBy paidTo amount").lean(),

        Expense.find({
            group: { $in: groupIds },
            $or: [
                { paidBy: req.user._id },
                { "splits.user": req.user._id }
            ]
        }).select("title amount paidBy category expenseDate group")
        .populate("group", "name")
        .populate("paidBy", "name")
        .sort({ expenseDate: -1, _id: -1 })
        .limit(5)
        .lean()
    ]);

    const expensesByGroup = groupBy(expenses, "group");
    const settlementsByGroup = groupBy(settlements, "group");

    let totalPaid = 0;
    let totalSpending = 0;
    let youOwe = 0;
    let youAreOwed = 0;
    let totalSettlementsSent = 0;
    let totalSettlementsReceived = 0;

    const categoryBreakdown = new Map();
    const monthlySpending = new Map();
    const pendingSettlements = [];
    const groupSummaries = [];

    for (const expense of expenses) {
        if (String(expense.paidBy) === userId) {
            totalPaid += expense.amount;
        }

        const split = expense.splits.find(
            (split) => String(split.user) === userId
        );

        if (!split) continue;

        totalSpending += split.amount;

        const category = expense.category || "other";

        categoryBreakdown.set(
            category,
            (categoryBreakdown.get(category) || 0) + split.amount
        );

        const month = new Date(expense.expenseDate).toISOString().slice(0, 7);

        monthlySpending.set(
            month,
            (monthlySpending.get(month) || 0) + split.amount
        );
    }

    for (const group of groups) {
        const groupId = String(group._id);

        const groupExpenses =
            expensesByGroup.get(groupId) || [];

        const groupSettlements =
            settlementsByGroup.get(groupId) || [];

        const balances = calculateBalances(group.members, groupExpenses, groupSettlements);

        const balance = balances.find(
            (balance) => balance.user === userId
        );

        const netBalance = balance?.netBalance ?? 0;

        youOwe += Math.max(0, -netBalance);
        youAreOwed += Math.max(0, netBalance);

        totalSettlementsSent += balance?.settlementsSent ?? 0;
        totalSettlementsReceived += balance?.settlementsReceived ?? 0;

        groupSummaries.push({
            groupId: group._id,
            groupName: group.name,
            memberCount: group.members.length,
            expenseCount: groupExpenses.length,
            netBalance
        });

        const suggestions = simplifyDebts(balances);

        for (const transaction of suggestions) {
            if (
                transaction.from === userId ||
                transaction.to === userId
            ) {
                pendingSettlements.push({
                    ...transaction,
                    groupId: group._id,
                    groupName: group.name
                });
            }
        }
    }

    return res.status(200).json({
        success: true,
        data: {
            summary: {
                totalGroups: groups.length,
                totalPaid,
                totalSpending,
                youOwe,
                youAreOwed,
                netBalance: youAreOwed - youOwe,
                totalSettlementsSent,
                totalSettlementsReceived
            },

            categoryBreakdown: Array.from(
                categoryBreakdown,
                ([category, amount]) => ({
                    category,
                    amount
                })
            ),

            monthlySpending: Array.from(
                monthlySpending,
                ([month, amount]) => ({
                    month,
                    amount
                })
            ).sort((a, b) => a.month.localeCompare(b.month)),

            groupSummaries,
            recentExpenses,
            pendingSettlements
        }
    });
};

export const getGroupSummary = async (req, res) => {
    const group = req.group;

    const [expenses, settlements] = await Promise.all([
        Expense.find({
            group: group._id
        })
            .select("paidBy amount splits.user splits.amount category")
            .lean(),

        Settlement.find({
            group: group._id
        })
            .select("paidBy paidTo amount")
            .lean()
    ]);

    let totalExpenses = 0;
    let totalSettled = 0;

    const categoryBreakdown = new Map();

    for (const expense of expenses) {
        totalExpenses += expense.amount;

        const category = expense.category || "other";

        categoryBreakdown.set(
            category,
            (categoryBreakdown.get(category) || 0) + expense.amount
        );
    }

    for (const settlement of settlements) {
        totalSettled += settlement.amount;
    }

    const balances = calculateBalances(
        group.members,
        expenses,
        settlements
    );

    const outstandingAmount = balances.reduce(
        (total, balance) =>
            total + Math.max(0, balance.netBalance),
        0
    );

    return res.status(200).json({
        success: true,
        data: {
            totalExpenses,
            totalSettled,
            outstandingAmount,
            memberCount: group.members.length,
            expenseCount: expenses.length,
            settlementCount: settlements.length,

            categoryBreakdown: Array.from(
                categoryBreakdown,
                ([category, amount]) => ({
                    category,
                    amount
                })
            ),

            balances,
            suggestedSettlements: simplifyDebts(balances)
        }
    });
};