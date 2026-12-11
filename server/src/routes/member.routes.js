import { Router } from "express";
import { getMembers, addMember, removeMember } from "../controllers/member.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import { isGroupMember, isGroupAdmin } from "../middlewares/group.middleware.js";
import { validate, validateIds } from "../middlewares/validate.middleware.js";
import { groupWrite } from "../middlewares/groupWrite.middleware.js";
import * as s from "../validators/schemas.js";

const router = Router();
router.get("/groups/:groupId/members", protect, isGroupMember, getMembers);
router.post("/groups/:groupId/members", protect, groupWrite, isGroupMember, isGroupAdmin, validate(s.member), addMember);
router.delete("/groups/:groupId/members/:userId", protect, validateIds, groupWrite, isGroupMember, isGroupAdmin, removeMember);

export default router;
