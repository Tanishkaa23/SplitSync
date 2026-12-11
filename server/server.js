import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import connectDB from "./src/config/db.js";
import { connectRedis } from "./src/config/redis.js";
import { apiLimiter } from "./src/middlewares/rateLimit.middleware.js";
import { verifyOrigin } from "./src/middlewares/origin.middleware.js";
import { notFound, errorHandler } from "./src/middlewares/error.middleware.js";
import authRoutes from "./src/routes/auth.routes.js";
import groupRoutes from "./src/routes/group.routes.js";
import memberRoutes from "./src/routes/member.routes.js";
import expenseRoutes from "./src/routes/expense.routes.js";
import settlementRoutes from "./src/routes/settlement.routes.js";
import balanceRoutes from "./src/routes/balance.routes.js";
import dashboardRoutes from "./src/routes/dashboard.routes.js";

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use("/api", verifyOrigin);
app.get("/api/health", (req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ success: ready });
});
app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api", memberRoutes);
app.use("/api", expenseRoutes);
app.use("/api", settlementRoutes);
app.use("/api", balanceRoutes);
app.use("/api", dashboardRoutes);
app.use(notFound);
app.use(errorHandler);

try {
    if (!process.env.MONGO_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error("Set MONGO_URI and a JWT_SECRET of at least 32 characters");
    await connectDB();
    await Promise.all(Object.values(mongoose.models).map(model => model.init()));
    void connectRedis();
    app.listen(process.env.PORT || 5000, "0.0.0.0", () => console.log("API listening"));
} catch (error) {
    console.error(error.message);
    process.exit(1);
}
