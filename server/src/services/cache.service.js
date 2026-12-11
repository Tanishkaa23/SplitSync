import redisClient from "../config/redis.js";

export const getCache = async (key) => {
    if (redisClient.status !== "ready") return null;

    try {
        const data = await redisClient.get(key);

        return data ? JSON.parse(data) : null;
    } catch (error) {
        console.error("Cache read failed:", error.message);

        return null;
    }
};

export const setCache = async (key, data, ttl = 60) => {
    if (redisClient.status !== "ready") return;

    try {
        await redisClient.set(
            key,
            JSON.stringify(data),
            "EX", ttl
        );
    } catch (error) {
        console.error("Cache write failed:", error.message);
    }
};

export const deleteCache = async (...keys) => {
    if (redisClient.status !== "ready" || !keys.length) return;

    try {
        await redisClient.del(...new Set(keys));
    } catch (error) {
        console.error("Cache deletion failed:", error.message);
    }
};

export const invalidateGroupCache = async (group) => {
    const groupId = String(group._id);

    const keys = [
        `group:${groupId}:balances`,
        `group:${groupId}:debts`,
        `group:${groupId}:summary`
    ];

    for (const member of group.members) {
        const userId = String(
            member.user?._id ?? member.user
        );

        keys.push(
            `user:${userId}:dashboard`,
            `user:${userId}:balances`
        );
    }

    await deleteCache(...keys);
};