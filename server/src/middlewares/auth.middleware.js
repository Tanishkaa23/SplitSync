import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import mongoose from "mongoose";

export const protect = async (req, res, next) => {
  let payload;

  try {
    payload = jwt.verify(req.cookies.token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }
  
  if (!mongoose.isObjectIdOrHexString(payload.userId))
    return res.status(401).json({ success: false, message: "Invalid session" });

  req.user = await User.findById(payload.userId).select("name email");

  if (!req.user)
    return res.status(401).json({ success: false, message: "Invalid session" });

  next();
};
