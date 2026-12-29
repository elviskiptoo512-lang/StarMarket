
import express from "express";
import Notification from "../models/Notification.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// Get notifications for the logged-in student
router.get("/", async (req, res) => {
    try {
        const notifications = await Notification.find({
            recipient: req.user.id,
        })
            .populate("sender", "name profileImage")
            .sort({ createdAt: -1 })
            .limit(50);

        const unreadCount = await Notification.countDocuments({
            recipient: req.user.id,
            read: false,
        });

        res.json({ notifications, unreadCount });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Mark one notification as read
router.patch("/:id/read", async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                recipient: req.user.id,
            },
            { read: true },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found.",
            });
        }

        res.json(notification);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Mark all notifications as read
router.patch("/read-all", async (req, res) => {
    try {
        await Notification.updateMany(
            {
                recipient: req.user.id,
                read: false,
            },
            { read: true }
        );

        res.json({ message: "All notifications marked as read." });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Delete one notification
router.delete("/:id", async (req, res) => {
    try {
        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            recipient: req.user.id,
        });

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found.",
            });
        }

        res.json({ message: "Notification deleted." });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
