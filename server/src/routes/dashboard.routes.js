import express from "express";

import {getDashboard, getGroupSummary} from "../controllers/dashboard.controller.js";

import {protect} from "../middlewares/auth.middleware.js";

import {isGroupMember} from "../middlewares/group.middleware.js";

import {cacheResponse} from "../middlewares/cache.middleware.js";

const router = express.Router();

router.get("/dashboard",protect,
    cacheResponse(
        (req) => `user:${req.user._id}:dashboard`,
        60
    ),
    getDashboard
);

router.get("/groups/:groupId/summary", protect,
    isGroupMember,
    cacheResponse(
        (req) => `group:${req.group._id}:summary`,
        60
    ),
    getGroupSummary
);

export default router;