import mongoose from "mongoose";
import Expense from "../models/expense.model.js";
import Group from "../models/group.model.js";
import {calculateSplits} from "../services/split.service.js";
import {invalidateGroupCache} from "../services/cache.service.js";

const isMember = (group, userId) => {
    return group.members.some(
        (member) => String(member.user) === String(userId)
    );
};

const canModifyExpense = (req, expense) => {
    const userId = String(req.user._id);

    const isCreator = String(expense.createdBy) === userId;

    const isAdmin = req.group.members.some(
        (member) => String(member.user) === userId && member.role === "admin"
    );
    return isCreator || isAdmin;
};

const getPagination = (query) => {
    const page = Math.max(1, parseInt(query.page, 10) || 1 );
    const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));

    return {
        page,
        limit,
        skip: (page - 1) * limit
    };
};

const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

export const createExpense = async (req, res) => {
    const {title, description, amount, paidBy, splitType = "equal", splits, category, expenseDate} = req.body;

    const group = req.group;

    if (!Number.isSafeInteger(amount) || amount <= 0) {
        return res.status(400).json({
            success: false,
            message: "Amount must be a positive integer in paise"
        });
    }

    if (!isMember(group, paidBy)) {
        return res.status(400).json({
            success: false,
            message: "Payer must be a group member"
        });
    }

    if (!Array.isArray(splits) || !splits.length) {
        return res.status(400).json({
            success: false,
            message: "At least one participant is required"
        });
    }

    if (splits.some((split) => !split || !isMember(group, split.user))) {
        return res.status(400).json({
            success: false,
            message: "All participants must be group members"
        });
    }

    const calculatedSplits = calculateSplits(
        amount,
        splitType,
        splits
    );

    const expense = await Expense.create({
        group: group._id,
        title,
        description,
        amount,
        paidBy,
        splitType,
        splits: calculatedSplits,
        category,
        expenseDate,
        createdBy: req.user._id
    });

    await invalidateGroupCache(group);

    return res.status(201).json({
        success: true,
        message: "Expense added successfully",
        data: expense
    });
};

export const getGroupExpenses = async (req, res) => {
    const {search, category, paidBy, from, to, sort} = req.query;

    const {page, limit, skip} = getPagination(req.query);

    const filter = {group: req.group._id};

    if (typeof category === "string") {
        filter.category = category;
    }

    if (paidBy !== undefined) {
        if (
            typeof paidBy !== "string" ||
            !mongoose.isObjectIdOrHexString(paidBy)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid payer ID"
            });
        }

        filter.paidBy = paidBy;
    }

    if (typeof search === "string" && search.trim()) {
        filter.title = {
            $regex: escapeRegex(search.trim().slice(0, 100)),
            $options: "i"
        };
    }

    if (from !== undefined || to !== undefined) {
        filter.expenseDate = {};

        if (from !== undefined) {
            const startDate = new Date(from);

            if (
                typeof from !== "string" ||
                Number.isNaN(startDate.getTime())
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid start date"
                });
            }

            filter.expenseDate.$gte = startDate;
        }

        if (to !== undefined) {
            const endDate = new Date(to);

            if (
                typeof to !== "string" ||
                Number.isNaN(endDate.getTime())
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid end date"
                });
            }

            if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
                endDate.setUTCHours(23, 59, 59, 999);
            }

            filter.expenseDate.$lte = endDate;
        }

        if (
            filter.expenseDate.$gte &&
            filter.expenseDate.$lte &&
            filter.expenseDate.$gte > filter.expenseDate.$lte
        ) {
            return res.status(400).json({
                success: false,
                message: "Start date cannot be after end date"
            });
        }
    }

    const sortOptions = {
        oldest: { expenseDate: 1, _id: 1 },
        latest: { expenseDate: -1, _id: -1 },
        highest: { amount: -1, _id: -1 },
        lowest: { amount: 1, _id: 1 }
    };

    const sortOrder =
        typeof sort === "string" && Object.hasOwn(sortOptions, sort)
            ? sortOptions[sort]
            : sortOptions.latest;

    const [expenses, total] = await Promise.all([
        Expense.find(filter)
        .populate("paidBy", "name email")
        .populate("splits.user", "name email")
        .populate("createdBy", "name")
        .sort(sortOrder)
        .skip(skip)
        .limit(limit)
        .lean(),

        Expense.countDocuments(filter)
    ]);

    return res.status(200).json({
        success: true,
        data: expenses,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    });
};

export const getExpenseById = async (req, res) => {
    const expense = await Expense.findOne({
        _id: req.params.expenseId,
        group: req.group._id
    })
        .populate("paidBy", "name email")
        .populate("splits.user", "name email")
        .populate("createdBy", "name")
        .lean();

    if (!expense) {
        return res.status(404).json({
            success: false,
            message: "Expense not found"
        });
    }

    return res.status(200).json({
        success: true,
        data: expense
    });
};

export const updateExpense = async (req, res) => {
    const expense = await Expense.findOne({
        _id: req.params.expenseId,
        group: req.group._id
    });

    if (!expense) {
        return res.status(404).json({
            success: false,
            message: "Expense not found"
        });
    }

    if (!canModifyExpense(req, expense)) {
        return res.status(403).json({
            success: false,
            message: "You cannot edit this expense"
        });
    }

    const {title, description, amount, paidBy, splitType, splits, category, expenseDate} = req.body;
    const updatedAmount = amount ?? expense.amount;
    const updatedPayer = paidBy ?? expense.paidBy;
    const updatedSplitType = splitType ?? expense.splitType;

    if (
        updatedSplitType !== expense.splitType &&
        updatedSplitType !== "equal" &&
        splits === undefined
    ) {
        return res.status(400).json({
            success: false,
            message: "Provide new split values when changing the split type"
        });
    }

    const updatedSplits = splits ?? expense.splits.map(
        (split) => ({
            user: split.user,
            value: split.value
        })
    );

    if (
        !Number.isSafeInteger(updatedAmount) ||
        updatedAmount <= 0
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid expense amount"
        });
    }

    if (!isMember(req.group, updatedPayer)) {
        return res.status(400).json({
            success: false,
            message: "Payer must be a group member"
        });
    }

    if (
        !Array.isArray(updatedSplits) ||
        !updatedSplits.length ||
        updatedSplits.some(
            (split) => !split || !isMember(req.group, split.user)
        )
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid expense participants"
        });
    }

    const calculatedSplits = calculateSplits(
        updatedAmount,
        updatedSplitType,
        updatedSplits
    );

    expense.amount = updatedAmount;
    expense.paidBy = updatedPayer;
    expense.splitType = updatedSplitType;
    expense.splits = calculatedSplits;

    if (title !== undefined) expense.title = title;
    if (description !== undefined) expense.description = description;
    if (category !== undefined) expense.category = category;
    if (expenseDate !== undefined) expense.expenseDate = expenseDate;

    await expense.save();

    await invalidateGroupCache(req.group);

    return res.status(200).json({
        success: true,
        message: "Expense updated successfully",
        data: expense
    });
};

export const deleteExpense = async (req, res) => {
    const expense = await Expense.findOne({
        _id: req.params.expenseId,
        group: req.group._id
    });

    if (!expense) {
        return res.status(404).json({
            success: false,
            message: "Expense not found"
        });
    }

    if (!canModifyExpense(req, expense)) {
        return res.status(403).json({
            success: false,
            message: "You cannot delete this expense"
        });
    }

    await expense.deleteOne();

    await invalidateGroupCache(req.group);

    return res.status(200).json({
        success: true,
        message: "Expense deleted successfully"
    });
};

export const getMyExpenses = async (req, res) => {
    const userId = req.user._id;

    const { page, limit, skip } = getPagination(req.query);

    const groupIds = await Group.find({
        "members.user": userId
    }).distinct("_id");

    const filter = {
        group: { $in: groupIds },
        $or: [
            { paidBy: userId },
            { "splits.user": userId }
        ]
    };

    const [expenses, total] = await Promise.all([
        Expense.find(filter)
            .populate("group", "name")
            .populate("paidBy", "name")
            .populate("splits.user", "name")
            .sort({ expenseDate: -1, _id: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

        Expense.countDocuments(filter)
    ]);

    return res.status(200).json({
        success: true,
        data: expenses,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    });
};