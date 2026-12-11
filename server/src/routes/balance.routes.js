import express from "express";

import {getGroupBalances, getSimplifiedDebts, getMyBalances} from "../controllers/balance.controller.js";

import {protect} from "../middlewares/auth.middleware.js";

import {isGroupMember} from "../middlewares/group.middleware.js";

import {cacheResponse} from "../middlewares/cache.middleware.js";

const router = express.Router();

router.get("/groups/:groupId/balances", protect, isGroupMember,
    cacheResponse(
        (req) => `group:${req.group._id}:balances`,
        60
    ),
    getGroupBalances
);

router.get("/groups/:groupId/balances/simplified", protect, isGroupMember,
    cacheResponse(
        (req) => `group:${req.group._id}:debts`,
        60
    ),
    getSimplifiedDebts
);

router.get("/balances/me", protect,
    cacheResponse(
        (req) => `user:${req.user._id}:balances`,
        60
    ),
    getMyBalances
);

export default router;