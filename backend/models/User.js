
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            match: [
                /^[a-zA-Z0-9._%+-]+@daystar\.ac\.ke$/,
                "Use a valid Daystar University email address.",
            ],
        },

        password: {
            type: String,
            required: true,
            minlength: 8,
        },

        profileImage: {
            type: String,
            default: "",
        },

        phone: {
            type: String,
            default: "",
        },

        location: {
            type: String,
            default: "",
        },

        favorites: [
    {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
    },
],

        role: {
            type: String,
            enum: ["student", "admin"],
            default: "student",
        },

                // Account suspension
        isSuspended: {
            type: Boolean,
            default: false,
        },

        suspensionReason: {
            type: String,
            default: "",
            trim: true,
        },

        // Email verification
        isEmailVerified: {
            type: Boolean,
            default: false,
        },

        emailVerificationCodeHash: {
            type: String,
            default: null,
            select: false,
        },

        emailVerificationExpires: {
            type: Date,
            default: null,
        },

        emailVerificationAttempts: {
            type: Number,
            default: 0,
        },

        emailVerificationLastSentAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true }
);

export default mongoose.model("User", userSchema);
