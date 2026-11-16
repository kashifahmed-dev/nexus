import emailjs from "@emailjs/nodejs";
import { env } from "../../../configs/env.config.js";
import redis from "../../DB/redis.db.js";

type ReturnPayload = {
  success: boolean;
  msg: string;
  data: any | null;
};

const OTP_CHARS = "1234567890";
const OTP_TTL_SECONDS = 15 * 60; // 15 minutes (900s)

/**
 * Helper to dispatch the EmailJS template
 */
const sendEmail = async (
  toEmail: string,
  otp: string,
): Promise<ReturnPayload> => {
  try {
    const templateParams = {
      email: toEmail,
      passcode: otp,
    };

    const response = await emailjs.send(
      env.EMAILJS_SERVICE_ID!,
      env.EMAILJS_OTP_TEMPLATE_ID!,
      templateParams,
      {
        publicKey: env.EMAILJS_PUBLIC_KEY!,
        privateKey: env.EMAILJS_PRIVATE_KEY!,
      },
    );

    return {
      success: true,
      msg: "OTP sent successfully to your email!",
      data: response,
    };
  } catch (error: any) {
    console.error("[EMAIL SERVICE] Error sending email:", error);
    return {
      success: false,
      msg: error.message || "Failed to send email. Please try again.",
      data: null,
    };
  }
};

/**
 * 1. Generates a 6-digit OTP, stores it in Redis with 15-minute TTL, and sends the email
 * @param email
 */
const SendOTPEmail = async (email: string): Promise<ReturnPayload> => {
  try {
    if (!email) throw new Error("Email address is required!");

    const normalizedEmail = email.trim().toLowerCase();

    // Generate 6-digit OTP
    let otp = "";
    for (let i = 0; i < 6; i++) {
      const randomIndex = Math.floor(Math.random() * 10);
      otp += OTP_CHARS[randomIndex];
    }

    // Send email first
    const emailResult = await sendEmail(normalizedEmail, otp);
    if (!emailResult.success) {
      return emailResult;
    }

    // Store in Upstash Redis with 15-minute (900s) automatic TTL
    await redis.set(`otp:${normalizedEmail}`, otp, { ex: OTP_TTL_SECONDS });

    return {
      success: true,
      msg: "OTP sent successfully! Please check your inbox.",
      data: { otp, expiresInMinutes: 15 },
    };
  } catch (error: any) {
    return { success: false, msg: error.message, data: null };
  }
};

// Alias for SendOTPEmail
const VerifyEmail = SendOTPEmail;

/**
 * 2. Validate user-entered OTP against the stored code in Redis
 * @param email
 * @param userEnteredOtp
 */
const ValidateOTP = async (
  email: string,
  userEnteredOtp: string,
): Promise<ReturnPayload> => {
  try {
    if (!email || !userEnteredOtp) {
      throw new Error("Email and OTP are required!");
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Fetch OTP directly from Redis
    const storedOtp = await redis.get<number>(`otp:${normalizedEmail}`);

    if (!storedOtp) {
      return {
        success: false,
        msg: "No OTP request found for this email, or it has expired.",
        data: null,
      };
    }

    // Compare code
    if (Number(storedOtp) !== Number(userEnteredOtp.trim())) {
      return {
        success: false,
        msg: "Invalid OTP! Please double check and try again.",
        data: null,
      };
    }

    // Verification successful: delete OTP immediately to prevent replay attacks
    await redis.del(`otp:${normalizedEmail}`);

    return {
      success: true,
      msg: "Email verified successfully!",
      data: { email: normalizedEmail },
    };
  } catch (error: any) {
    return { success: false, msg: error.message, data: null };
  }
};

/**
 * 3. Clear/Cancel OTP from Redis manually
 * @param email
 */
const ClearOTP = async (email: string): Promise<void> => {
  const normalizedEmail = email.trim().toLowerCase();
  await redis.del(`otp:${normalizedEmail}`);
};

export { SendOTPEmail, VerifyEmail, ValidateOTP, ClearOTP };
export type { ReturnPayload };
