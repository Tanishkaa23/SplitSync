import { Router } from "express";
import { getMySettlements, getGroupSettlements, createSettlement, deleteSettlement } from "../controllers/settlement.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import { isGroupMember } from "../middlewares/group.middleware.js";
import { validate, validateIds } from "../middlewares/validate.middleware.js";
import { groupWrite } from "../middlewares/groupWrite.middleware.js";
import * as s from "../validators/schemas.js";

const router = Router();
router.get("/settlements/me", protect, getMySettlements);
router.get("/groups/:groupId/settlements", protect, isGroupMember, getGroupSettlements);
router.post("/groups/:groupId/settlements", protect, groupWrite, isGroupMember, validate(s.settlement), createSettlement);
router.delete("/groups/:groupId/settlements/:settlementId", protect, validateIds, groupWrite, isGroupMember, deleteSettlement);

export default router;
