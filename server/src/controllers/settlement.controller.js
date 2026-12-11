import Settlement from "../models/settlement.model.js";
import Expense from "../models/expense.model.js";
import Group from "../models/group.model.js";

import {calculateBalances} from "../services/balance.service.js";

import {validateSettlement} from "../services/settlement.service.js";

import {invalidateGroupCache} from "../services/cache.service.js";

const getPagination = (query) => {
    const page = Math.max(
        1,
        parseInt(query.page, 10) || 1
    );

    const limit = Math.min(
        50,
        Math.max(1, parseInt(query.limit, 10) || 10)
    );

    return {
        page,
        limit,
        skip: (page - 1) * limit
    };
};

export const createSettlement = async (req, res) => {
    const {
        paidTo,
        amount,
        note,
        paymentDate
    } = req.body;

    const paidBy = String(req.user._id);
    const group = req.group;

    const receiver = group.members.find(
        (member) => String(member.user) === String(paidTo)
    );

    if (!receiver) {
        return res.status(400).json({
            success: false,
            message: "Receiver must be a group member"
        });
    }

    const [expenses, settlements] = await Promise.all([
        Expense.find({
            group: group._id
        })
            .select("paidBy amount splits.user splits.amount")
            .lean(),

        Settlement.find({
            group: group._id
        })
            .select("paidBy paidTo amount")
            .lean()
    ]);

    const balances = calculateBalances(
        group.members,
        expenses,
        settlements
    );

    const validation = validateSettlement(
        balances,
        paidBy,
        paidTo,
        amount
    );

    if (!validation.valid) {
        return res.status(400).json({
            success: false,
            message: validation.message,
            maxAmount: validation.maxAmount
        });
    }


    const settlement = await Settlement.create({
        group: group._id,
        paidBy,
        paidTo,
        amount,
        note,
        paymentDate,
        createdBy: req.user._id
    });

    await invalidateGroupCache(group);

    return res.status(201).json({
        success: true,
        message: "Settlement recorded successfully",
        data: settlement
    });
};

export const getGroupSettlements = async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);

    const filter = {
        group: req.group._id
    };

    const [settlements, total] = await Promise.all([
        Settlement.find(filter)
            .populate("paidBy", "name email")
            .populate("paidTo", "name email")
            .sort({ paymentDate: -1, _id: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

        Settlement.countDocuments(filter)
    ]);

    return res.status(200).json({
        success: true,
        data: settlements,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    });
};

export const getMySettlements = async (req, res) => {
    const userId = req.user._id;

    const { page, limit, skip } = getPagination(req.query);

    const groupIds = await Group.find({
        "members.user": userId
    }).distinct("_id");

    const filter = {
        group: { $in: groupIds },
        $or: [
            { paidBy: userId },
            { paidTo: userId }
        ]
    };

    const [settlements, total] = await Promise.all([
        Settlement.find(filter)
            .populate("group", "name")
            .populate("paidBy", "name")
            .populate("paidTo", "name")
            .sort({ paymentDate: -1, _id: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

        Settlement.countDocuments(filter)
    ]);

    return res.status(200).json({
        success: true,
        data: settlements,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    });
};

export const deleteSettlement = async (req, res) => {
    const settlement = await Settlement.findOne({
        _id: req.params.settlementId,
        group: req.group._id
    });

    if (!settlement) {
        return res.status(404).json({
            success: false,
            message: "Settlement not found"
        });
    }

    const userId = String(req.user._id);

    const isCreator = String(settlement.createdBy) === userId;

    const isAdmin = req.group.members.some(
        (member) =>
            String(member.user) === userId &&
            member.role === "admin"
    );

    if (!isCreator && !isAdmin) {
        return res.status(403).json({
            success: false,
            message: "You cannot delete this settlement"
        });
    }

    await settlement.deleteOne();

    await invalidateGroupCache(req.group);

    return res.status(200).json({
        success: true,
        message: "Settlement removed successfully"
    });
};