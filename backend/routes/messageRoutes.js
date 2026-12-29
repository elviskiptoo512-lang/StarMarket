
import express from "express";
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";
import Notification from "../models/Notification.js";

const router = express.Router();

router.use(authMiddleware);

// GET: All conversations with unread counts
router.get("/conversations", async (req, res) => {
    try {
        const conversations = await Conversation.find({
            participants: req.user.id,
        })
            .populate("participants", "name profileImage")
            .populate("product", "title price images status")
            .sort({ lastMessageAt: -1 });

        const unreadCounts = await Message.aggregate([
            {
                $match: {
                    conversationId: {
                        $in: conversations.map((conversation) => conversation._id),
                    },
                    receiver: new mongoose.Types.ObjectId(req.user.id),
                    read: false,
                },
            },
            {
                $group: {
                    _id: "$conversationId",
                    count: { $sum: 1 },
                },
            },
        ]);

        const countMap = {};

        unreadCounts.forEach((item) => {
            countMap[String(item._id)] = item.count;
        });

        const results = conversations.map((conversation) => ({
            ...conversation.toObject(),
            unreadCount: countMap[String(conversation._id)] || 0,
        }));

        res.json(results);
    } catch (error) {
        console.error("Conversation loading error:", error);
        res.status(500).json({ message: error.message });
    }
});

// POST: Start or retrieve a conversation
router.post("/conversations", async (req, res) => {
    try {
        const { receiverId, productId } = req.body;
        const senderId = req.user.id;

        if (
            !mongoose.Types.ObjectId.isValid(receiverId) ||
            !mongoose.Types.ObjectId.isValid(productId)
        ) {
            return res.status(400).json({
                message: "Invalid student or product ID.",
            });
        }

        if (String(receiverId) === String(senderId)) {
            return res.status(400).json({
                message: "You cannot message yourself.",
            });
        }

        const receiver = await User.findById(receiverId);
        const product = await Product.findById(productId);

        if (!receiver || !product) {
            return res.status(404).json({
                message: "Student or product not found.",
            });
        }

        if (String(product.sellerId) !== String(receiverId)) {
            return res.status(400).json({
                message: "The selected student is not this product's seller.",
            });
        }

        let conversation = await Conversation.findOne({
            participants: { $all: [senderId, receiverId] },
            product: productId,
        });

        if (!conversation) {
            conversation = await Conversation.create({
                participants: [senderId, receiverId],
                product: productId,
            });
        }

        res.status(200).json(conversation);
    } catch (error) {
        console.error("Conversation creation error:", error);
        res.status(500).json({ message: error.message });
    }
});

// GET: Messages in a conversation
router.get("/conversations/:id/messages", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid conversation ID.",
            });
        }

        const conversation = await Conversation.findOne({
            _id: id,
            participants: req.user.id,
        });

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found.",
            });
        }

        const messages = await Message.find({
            conversationId: id,
        })
            .populate("sender", "name profileImage")
            .populate("receiver", "name profileImage")
            .sort({ createdAt: 1 });

        await Message.updateMany(
            {
                conversationId: id,
                receiver: req.user.id,
                read: false,
            },
            { read: true }
        );

        res.json(messages);
    } catch (error) {
        console.error("Message loading error:", error);
        res.status(500).json({ message: error.message });
    }
});

// POST: Send a normal message or submit an offer
router.post("/conversations/:id/messages", async (req, res) => {
    try {
        const { id } = req.params;
        const { text, type = "text", offerAmount } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid conversation ID.",
            });
        }

        if (!["text", "offer"].includes(type)) {
            return res.status(400).json({
                message: "Invalid message type.",
            });
        }

        if (type === "text" && (!text || !text.trim())) {
            return res.status(400).json({
                message: "Message cannot be empty.",
            });
        }

        if (
            type === "offer" &&
            (!Number.isFinite(Number(offerAmount)) || Number(offerAmount) <= 0)
        ) {
            return res.status(400).json({
                message: "Enter a valid offer amount.",
            });
        }

        const conversation = await Conversation.findOne({
            _id: id,
            participants: req.user.id,
        });

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found.",
            });
        }

        const receiverId = conversation.participants.find(
            (participant) => String(participant) !== String(req.user.id)
        );

        if (!receiverId) {
            return res.status(400).json({
                message: "Conversation recipient not found.",
            });
        }

        const messageText =
            type === "offer"
                ? `Offer: KSh ${Number(offerAmount).toLocaleString()}`
                : text.trim();

        const message = await Message.create({
            conversationId: conversation._id,
            sender: req.user.id,
            receiver: receiverId,
            product: conversation.product,
            text: messageText,
            type,
            offerAmount: type === "offer" ? Number(offerAmount) : null,
            offerStatus: type === "offer" ? "pending" : null,
        });

        conversation.lastMessage = messageText;
        conversation.lastMessageAt = new Date();
        await conversation.save();

        const populatedMessage = await Message.findById(message._id)
            .populate("sender", "name profileImage")
            .populate("receiver", "name profileImage");

        const io = req.app.get("io");

        // Deliver message instantly
        io.to(String(receiverId)).emit("newMessage", populatedMessage);

        // Create and deliver notification
        try {
            const notification = await Notification.create({
                recipient: receiverId,
                sender: req.user.id,
                type: type === "offer" ? "offer" : "message",
                title:
                    type === "offer"
                        ? `New offer from ${populatedMessage.sender.name}`
                        : `New message from ${populatedMessage.sender.name}`,
                message: messageText,
                link: `/messages?conversation=${conversation._id}`,
            });

            const populatedNotification = await Notification.findById(
                notification._id
            ).populate("sender", "name profileImage");

            io.to(String(receiverId)).emit(
                "newNotification",
                populatedNotification
            );
        } catch (notificationError) {
            console.error("Notification creation failed:", notificationError);
        }

        res.status(201).json(populatedMessage);
    } catch (error) {
        console.error("Message sending error:", error);
        res.status(500).json({ message: error.message });
    }
});

// PATCH: Seller accepts or rejects an offer
router.patch("/:messageId/offer-status", async (req, res) => {
    try {
        const { messageId } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(messageId)) {
            return res.status(400).json({
                message: "Invalid offer ID.",
            });
        }

        if (!["accepted", "rejected"].includes(status)) {
            return res.status(400).json({
                message: "Invalid offer decision.",
            });
        }

        const offer = await Message.findOne({
            _id: messageId,
            type: "offer",
        });

        if (!offer) {
            return res.status(404).json({
                message: "Offer not found.",
            });
        }

        if (String(offer.receiver) !== String(req.user.id)) {
            return res.status(403).json({
                message: "Only the seller can respond to this offer.",
            });
        }

        if (offer.offerStatus !== "pending") {
            return res.status(400).json({
                message: "This offer has already been answered.",
            });
        }

        offer.offerStatus = status;
        await offer.save();

        const populatedOffer = await Message.findById(offer._id)
            .populate("sender", "name profileImage")
            .populate("receiver", "name profileImage");

        const io = req.app.get("io");

        // Update the buyer's offer instantly
        io.to(String(offer.sender)).emit(
            "offerUpdated",
            populatedOffer
        );

        // Notify the buyer
        try {
            const notification = await Notification.create({
                recipient: offer.sender,
                sender: req.user.id,
                type: "offer",
                title: `Your offer was ${status}`,
                message: `Your offer of KSh ${Number(
                    offer.offerAmount
                ).toLocaleString()} was ${status}.`,
                link: `/messages?conversation=${offer.conversationId}`,
            });

            const populatedNotification = await Notification.findById(
                notification._id
            ).populate("sender", "name profileImage");

            io.to(String(offer.sender)).emit(
                "newNotification",
                populatedNotification
            );
        } catch (notificationError) {
            console.error("Offer notification failed:", notificationError);
        }

        res.json(populatedOffer);
    } catch (error) {
        console.error("Offer response error:", error);
        res.status(500).json({ message: error.message });
    }
});

export default router;
