import Group from "../models/group.model.js";
import Expense from "../models/expense.model.js";
import Settlement from "../models/settlement.model.js";
import {deleteCache, invalidateGroupCache} from "../services/cache.service.js";

export const createGroup = async (req, res) => {
    const { name, description, category } = req.body;

    if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
            success: false,
            message: "Group name is required"
        });
    }

    const group = await Group.create({
        name: name.trim(),
        description,
        category,
        createdBy: req.user._id,
        members: [
            {
                user: req.user._id,
                role: "admin",
                joinedAt: new Date()
            }
        ]
    });

    await deleteCache(
        `user:${req.user._id}:dashboard`,
        `user:${req.user._id}:balances`
    );

    return res.status(201).json({
        success: true,
        message: "Group created successfully",
        data: group
    });
};

export const getMyGroups = async (req, res) => {
    const groups = await Group.find({
        "members.user": req.user._id
    })
        .populate("members.user", "name email")
        .populate("createdBy", "name")
        .sort({ createdAt: -1 })
        .lean();

    return res.status(200).json({
        success: true,
        count: groups.length,
        data: groups
    });
};

export const getGroupById = async (req, res) => {
    const group = await req.group.populate([
        {
            path: "members.user",
            select: "name email"
        },
        {
            path: "createdBy",
            select: "name email"
        }
    ]);

    return res.status(200).json({
        success: true,
        data: group
    });
};

export const updateGroup = async (req, res) => {
    const { name, description, category } = req.body;

    const group = req.group;

    if (name !== undefined) group.name = name;
    if (description !== undefined) group.description = description;
    if (category !== undefined) group.category = category;

    await group.save();

    await invalidateGroupCache(group);

    return res.status(200).json({
        success: true,
        message: "Group updated successfully",
        data: group
    });
};

export const deleteGroup = async (req, res) => {
    const group = req.group;

    const [expense, settlement] = await Promise.all([
        Expense.exists({ group: group._id }),
        Settlement.exists({ group: group._id })
    ]);

    if (expense || settlement) {
        return res.status(409).json({
            success: false,
            message: "Cannot delete a group containing financial records"
        });
    }

    await group.deleteOne();

    await invalidateGroupCache(group);

    return res.status(200).json({
        success: true,
        message: "Group deleted successfully"
    });
};