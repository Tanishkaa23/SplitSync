import { Router } from "express";
import { getMyExpenses, getGroupExpenses, createExpense, getExpenseById, updateExpense, deleteExpense } from "../controllers/expense.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import { isGroupMember } from "../middlewares/group.middleware.js";
import { validate, validateIds } from "../middlewares/validate.middleware.js";
import { groupWrite } from "../middlewares/groupWrite.middleware.js";
import * as s from "../validators/schemas.js";

const router = Router();
router.get("/expenses", protect, getMyExpenses);
router.get("/groups/:groupId/expenses", protect, isGroupMember, getGroupExpenses);
router.post("/groups/:groupId/expenses", protect, groupWrite, isGroupMember, validate(s.expense), createExpense);
router.get("/groups/:groupId/expenses/:expenseId", protect, validateIds, isGroupMember, getExpenseById);
router.patch("/groups/:groupId/expenses/:expenseId", protect, validateIds, groupWrite, isGroupMember, validate(s.expense.partial()), updateExpense);
router.delete("/groups/:groupId/expenses/:expenseId", protect, validateIds, groupWrite, isGroupMember, deleteExpense);

export default router;
