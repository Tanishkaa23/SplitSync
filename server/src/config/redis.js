import Redis from "ioredis";

const redisClient = new Redis(process.env.REDIS_URL || "redis://127.0.0.1:6379", {
    lazyConnect: true,
    enableOfflineQueue: false,
    connectTimeout: 2000,
    commandTimeout: 1500,
    maxRetriesPerRequest: 1,
    retryStrategy: (attempt) => Math.min(attempt * 500, 5000)
});

redisClient.on("error", (error) => console.warn("Redis:", error.message));
export const connectRedis = async () => {
    try { await redisClient.connect(); }
    catch { console.warn("Redis unavailable; using MongoDB"); }
};

export default redisClient;
