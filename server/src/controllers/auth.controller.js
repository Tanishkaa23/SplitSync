import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const cookieOptions = {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000
};

const generateToken = (userId) => {
    return jwt.sign(
        { userId },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
};

export const registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    if (
        typeof name !== "string" ||
        !name.trim() ||
        typeof email !== "string" ||
        !email.trim() ||
        typeof password !== "string"
    ) {
        return res.status(400).json({
            success: false,
            message: "All fields are required"
        });
    }

    if (password.length < 8 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({
            success: false,
            message: "Password must contain at least 8 characters and at most 72 bytes"
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.exists({
        email: normalizedEmail
    });

    if (existingUser) {
        return res.status(409).json({
            success: false,
            message: "Email is already registered"
        });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword
    });

    const token = generateToken(user._id);

    res.cookie("token", token, cookieOptions);

    return res.status(201).json({
        success: true,
        message: "Registration successful",
        data: {
            _id: user._id,
            name: user.name,
            email: user.email
        }
    });
};

export const loginUser = async (req, res) => {
    const { email, password } = req.body;

    if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        Buffer.byteLength(password) > 72
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid credentials"
        });
    }

    const user = await User.findOne({
        email: email.trim().toLowerCase()
    }).select("+password");

    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({
            success: false,
            message: "Invalid email or password"
        });
    }

    const token = generateToken(user._id);

    res.cookie("token", token, cookieOptions);

    return res.status(200).json({
        success: true,
        message: "Login successful",
        data: {
            _id: user._id,
            name: user.name,
            email: user.email
        }
    });
};

export const logoutUser = async (req, res) => {
    const { maxAge, ...options } = cookieOptions;

    res.clearCookie("token", options);

    return res.status(200).json({
        success: true,
        message: "Logged out successfully"
    });
};

export const getCurrentUser = async (req, res) => {
    return res.status(200).json({
        success: true,
        data: {
            _id: req.user._id,
            name: req.user.name,
            email: req.user.email
        }
    });
};