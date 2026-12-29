
import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
    {
        conversationId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            index: true,
        },

        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        receiver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            default: null,
        },

        text: {
            type: String,
            required: true,
            trim: true,
            maxlength: 2000,
        },

        type: {
            type: String,
            enum: ["text", "offer"],
            default: "text",
        },

        offerAmount: {
            type: Number,
            min: 1,
            default: null,
        },

        offerStatus: {
            type: String,
            enum: ["pending", "accepted", "rejected"],
            default: null,
        },

        read: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

messageSchema.index({ conversationId: 1, createdAt: 1 });

const Message = mongoose.model("Message", messageSchema);

export default Message;
