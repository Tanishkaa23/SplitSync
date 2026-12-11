import Group from "../models/group.model.js";
import mongoose from "mongoose";

export const isGroupMember = async (req, res, next) => {
  if (!mongoose.isObjectIdOrHexString(req.params.groupId)) return res.status(400).json({ success: false, message: "Invalid group ID" });

  req.group = await Group.findById(req.params.groupId);

  if (!req.group)
    return res.status(404).json({ success: false, message: "Group not found" });

  if (!req.group.members.some((m) => m.user.equals(req.user._id))) return res.status(403).json({ success: false, message: "Group membership required" });

  next();
};
export const isGroupAdmin = (req, res, next) => {
  if(!req.group.members.some((m) => m.user.equals(req.user._id) && m.role === "admin")) return res.status(403).json({ success: false, message: "Admin access required" });
  next();
};
