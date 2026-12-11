import User from "../models/user.model.js";
import Group from "../models/group.model.js";
import Expense from "../models/expense.model.js";
import Settlement from "../models/settlement.model.js";

import {invalidateGroupCache} from "../services/cache.service.js";

export const getMembers = async (req, res) => {
    const group = await req.group.populate(
        "members.user",
        "name email"
    );

    return res.status(200).json({
        success: true,
        data: group.members
    });
};

export const addMember = async (req, res) => {
    const { email } = req.body;

    if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
            success: false,
            message: "Email is required"
        });
    }

    const user = await User.findOne({
        email: email.trim().toLowerCase()
    })
        .select("_id name email")
        .lean();

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "No registered user found with this email"
        });
    }

    const group = await Group.findOneAndUpdate(
        {
            _id: req.group._id,
            "members.user": { $ne: user._id }
        },
        {
            $push: {
                members: {
                    user: user._id,
                    role: "member",
                    joinedAt: new Date()
                }
            }
        },
        {
            new: true,
            runValidators: true
        }
    ).populate("members.user", "name email");

    if (!group) {
        return res.status(409).json({
            success: false,
            message: "User is already a group member or group no longer exists"
        });
    }

    await invalidateGroupCache(group);

    return res.status(200).json({
        success: true,
        message: "Member added successfully",
        data: group.members
    });
};

export const removeMember = async (req, res) => {
    const { userId } = req.params;

    const group = req.group;

    const member = group.members.find(
        (member) => String(member.user) === userId
    );

    if (!member) {
        return res.status(404).json({
            success: false,
            message: "Member not found"
        });
    }

    if (String(group.createdBy) === userId) {
        return res.status(400).json({
            success: false,
            message: "Group creator cannot be removed"
        });
    }

    const [expenseHistory, settlementHistory] = await Promise.all([
        Expense.exists({
            group: group._id,
            $or: [
                { paidBy: userId },
                { "splits.user": userId }
            ]
        }),

        Settlement.exists({
            group: group._id,
            $or: [
                { paidBy: userId },
                { paidTo: userId }
            ]
        })
    ]);

    if (expenseHistory || settlementHistory) {
        return res.status(409).json({
            success: false,
            message: "Cannot remove a member with financial history"
        });
    }

    const previousGroup = {
        _id: group._id,
        members: group.members.map((member) => ({
            user: member.user
        }))
    };

    const updatedGroup = await Group.findOneAndUpdate(
        {
            _id: group._id,
            "members.user": userId
        },
        {
            $pull: {
                members: { user: userId }
            }
        },
        {
            new: true,
            runValidators: true
        }
    ).populate("members.user", "name email");

    if (!updatedGroup) {
        return res.status(404).json({
            success: false,
            message: "Group or member not found"
        });
    }

    await invalidateGroupCache(previousGroup);

    return res.status(200).json({
        success: true,
        message: "Member removed successfully",
        data: updatedGroup.members
    });
};