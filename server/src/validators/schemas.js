import { z } from "zod";

const id = z.string().regex(/^[a-fA-F0-9]{24}$/).transform(s => s.toLowerCase());
const money = z.number().int().positive().max(1000000000000);
const email = z.string().trim().email().max(254).toLowerCase();
const password = z.string().min(8).refine(s => Buffer.byteLength(s) <= 72, "Password exceeds 72 bytes");
const date = z.string().refine(s => Number.isFinite(Date.parse(s)), "Invalid date");
export const register = z.object({ name: z.string().trim().min(1).max(100), email, password }).strict();
export const login = z.object({ email, password }).strict();
export const group = z.object({ name: z.string().trim().min(1).max(100), description: z.string().max(500).optional(), category: z.enum(["trip", "home", "friends", "office", "other"]).optional() }).strict();
export const member = z.object({ email }).strict();
export const expense = z.object({ title: z.string().trim().min(1).max(100), description: z.string().max(500).optional(), amount: money, paidBy: id, splitType: z.enum(["equal", "exact", "percentage", "shares"]).optional(), splits: z.array(z.object({ user: id, value: z.number().nonnegative().optional() }).strict()).min(1).max(200), category: z.enum(["food", "travel", "shopping", "entertainment", "accommodation", "bills", "other"]).optional(), expenseDate: date.optional() }).strict();
export const settlement = z.object({ paidTo: id, amount: money, note: z.string().max(500).optional(), paymentDate: date.optional() }).strict();
