import User from "../models/User.js";

const adminMiddleware = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user || user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied. Admin privileges required.",
            });
        }

        next();
    } catch (error) {
        return res.status(500).json({
            message: "Server error while checking admin privileges.",
        });
    }
};

export default adminMiddleware;