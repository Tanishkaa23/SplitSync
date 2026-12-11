import Group from "../models/group.model.js";
import Expense from "../models/expense.model.js";
import Settlement from "../models/settlement.model.js";
import {calculateBalances} from "../services/balance.service.js";
import {simplifyDebts} from "../services/settlement.service.js";
import {groupBy} from "../utils/groupBy.js";

const fetchGroupBalances = async (group) => {
    const [expenses, settlements] = await Promise.all([
        Expense.find({ group: group._id })
            .select("paidBy amount splits.user splits.amount")
            .lean(),

        Settlement.find({ group: group._id })
            .select("paidBy paidTo amount")
            .lean()
    ]);

    return calculateBalances(
        group.members,
        expenses,
        settlements
    );
};

export const getGroupBalances = async (req, res) => {
    const balances = await fetchGroupBalances(req.group);

    return res.status(200).json({
        success: true,
        data: balances
    });
};

export const getSimplifiedDebts = async (req, res) => {
    const balances = await fetchGroupBalances(req.group);

    const transactions = simplifyDebts(balances);

    return res.status(200).json({
        success: true,
        data: transactions
    });
};

export const getMyBalances = async (req, res) => {
    const userId = String(req.user._id);

    const groups = await Group.find({
        "members.user": req.user._id
    })
        .select("name members")
        .lean();

    const groupIds = groups.map((group) => group._id);

    const [expenses, settlements] = await Promise.all([
        Expense.find({
            group: { $in: groupIds }
        })
            .select("group paidBy amount splits.user splits.amount")
            .lean(),

        Settlement.find({
            group: { $in: groupIds }
        })
            .select("group paidBy paidTo amount")
            .lean()
    ]);

    const expensesByGroup = groupBy(expenses, "group");
    const settlementsByGroup = groupBy(settlements, "group");

    let youOwe = 0;
    let youAreOwed = 0;

    const groupBalances = groups.map((group) => {
        const groupId = String(group._id);

        const balances = calculateBalances(
            group.members,
            expensesByGroup.get(groupId) || [],
            settlementsByGroup.get(groupId) || []
        );

        const balance = balances.find(
            (balance) => balance.user === userId
        );

        const netBalance = balance?.netBalance ?? 0;

        youOwe += Math.max(0, -netBalance);
        youAreOwed += Math.max(0, netBalance);

        return {
            groupId: group._id,
            groupName: group.name,
            totalPaid: balance?.totalPaid ?? 0,
            totalShare: balance?.totalShare ?? 0,
            settlementsSent: balance?.settlementsSent ?? 0,
            settlementsReceived: balance?.settlementsReceived ?? 0,
            netBalance
        };
    });

    return res.status(200).json({
        success: true,
        data: {
            youOwe,
            youAreOwed,
            netBalance: youAreOwed - youOwe,
            groups: groupBalances
        }
    });
};