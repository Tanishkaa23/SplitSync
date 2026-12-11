import rateLimit from "express-rate-limit";

const options = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many requests" },
};
export const apiLimiter = rateLimit({ ...options, limit: 300 });
export const authLimiter = rateLimit({ ...options, limit: 20 });
