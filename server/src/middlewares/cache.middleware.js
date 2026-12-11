import {getCache, setCache} from "../services/cache.service.js";

export const cacheResponse = (getKey, ttl = 60) => {
    return async (req, res, next) => {
        const key = getKey(req);

        res.setHeader("Cache-Control", "private, no-store");

        const cachedData = await getCache(key);

        if (cachedData !== null) {
            res.setHeader("X-Cache", "HIT");

            return res.status(200).json(cachedData);
        }

        res.setHeader("X-Cache", "MISS");

        const originalJson = res.json.bind(res);

        res.json = (body) => {
            if (
                res.statusCode === 200 &&
                body?.success === true
            ) {
                void setCache(key, body, ttl);
            }

            return originalJson(body);
        };

        next();
    };
};