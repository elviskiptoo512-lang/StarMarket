
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const emailTransporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: process.env.EMAIL_SECURE === "true",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
    },
});

export const sendVerificationEmail = async (email, code) => {
    return emailTransporter.sendMail({
        from: `"StarMarket" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Verify your StarMarket account",
        text: `Your StarMarket verification code is ${code}. It expires in 10 minutes.`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 25px; border: 1px solid #e5eaf0; border-radius: 12px;">
                <h2 style="color: #003b73;">Welcome to StarMarket!</h2>
                <p>Use the verification code below to verify your Daystar University student account.</p>
                <div style="background: #f1f5f9; padding: 18px; text-align: center; border-radius: 8px;">
                    <h1 style="letter-spacing: 8px; color: #003b73;">${code}</h1>
                </div>
                <p>This code expires in <strong>10 minutes</strong>.</p>
                <p>If you did not create a StarMarket account, you can ignore this email.</p>
                <p style="color: #64748b;">StarMarket Team</p>
            </div>
        `,
    });
};
