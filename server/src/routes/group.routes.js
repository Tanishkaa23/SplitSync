import { Router } from "express";
import { createGroup, getMyGroups, getGroupById, updateGroup, deleteGroup } from "../controllers/group.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import { isGroupMember, isGroupAdmin } from "../middlewares/group.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { groupWrite } from "../middlewares/groupWrite.middleware.js";
import * as s from "../validators/schemas.js";

const router = Router();
router.post("/", protect, validate(s.group), createGroup);
router.get("/", protect, getMyGroups);
router.get("/:groupId", protect, isGroupMember, getGroupById);
router.patch("/:groupId", protect, groupWrite, isGroupMember, isGroupAdmin, validate(s.group.partial()), updateGroup);
router.delete("/:groupId", protect, groupWrite, isGroupMember, isGroupAdmin, deleteGroup);

export default router;
