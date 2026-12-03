
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Authentication required. Please log in.",
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Check the user's current account status
        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(401).json({
                message: "Account not found. Please log in again.",
            });
        }

        // Block suspended accounts
        if (user.isSuspended) {
            return res.status(403).json({
                message: "Your account has been suspended. Please contact StarMarket administration.",
            });
        }

        req.user = decoded;

        next();

    } catch (error) {
        if (error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError") {
            return res.status(401).json({
                message: "Invalid or expired token. Please log in again.",
            });
        }

        console.error("Authentication error:", error.message);

        return res.status(500).json({
            message: "Authentication failed. Please try again.",
        });
    }
};

export default authMiddleware;
