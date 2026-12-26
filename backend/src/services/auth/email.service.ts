import emailjs from "@emailjs/nodejs";
import { env } from "../../../configs/env.config.js";
import redis from "../../DB/redis.db.js";
import crypto from "crypto";
import { prisma } from "../../DB/connect.db.js";
import { AppError } from "../../utils/customErrorClass.js";
type ReturnPayload = {
  success: boolean;
  msg: string;
  data: any | null;
};

const OTP_CHARS = "1234567890";
const OTP_TTL_SECONDS = 15 * 60; // 15 minutes (900s)
const RETRY_SECONDS = 60 * 1000; //Calcualte at first runtime
/**
 * Helper to dispatch the EmailJS template
 */
const sendEmail = async (toEmail: string, otp: string) => {
  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": env.BREVO_API_KEY!,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: "Nexus PC AI",
          email: env.BREVO_SENDER_EMAIL,
        },
        to: [{ email: toEmail }],
        templateId: env.BREVO_OTP_TEMPLATE_ID,
        params: {
          passcode: otp,
          otp: otp,
          code: otp,
        },
      }),
    });
    if (!response.ok) {
      const errorData = (await response.json().catch(() => ({}))) as any;
      throw new AppError({
        errorStatus: "INTERNAL_ERROR",
        message:
          errorData.message ||
          `Brevo request failed with status ${response.status}`,
      });
    }
    return {
      success: true,
      msg: "OTP sent successfully to your email!",
      data: null,
    };
  } catch (error: any) {
    console.error("[BREVO EMAIL SERVICE] Error sending email:", error.message);
    return {
      success: false,
      msg: error.message || "Failed to send email. Please try again.",
      data: null,
    };
  }
};
// const sendEmail = async (
//   toEmail: string,
//   otp: string,
// ): Promise<ReturnPayload> => {
//   try {
//     const templateParams = {
//       email: toEmail,
//       passcode: otp,
//     };

//     const response = await emailjs.send(
//       env.EMAILJS_SERVICE_ID!,
//       env.EMAILJS_OTP_TEMPLATE_ID!,
//       templateParams,
//       {
//         publicKey: env.EMAILJS_PUBLIC_KEY!,
//         privateKey: env.EMAILJS_PRIVATE_KEY!,
//       },
//     );

//     return {
//       success: true,
//       msg: "OTP sent successfully to your email!",
//       data: response,
//     };
//   } catch (error: any) {
//     console.error("[EMAIL SERVICE] Error sending email:", error);
//     return {
//       success: false,
//       msg: error.message || "Failed to send email. Please try again.",
//       data: null,
//     };
//   }
// };

/**
 * 1. Generates a 6-digit OTP, stores it in Redis with 15-minute TTL, and sends the email
 * @param email
 */
const SendOTPEmail = async (
  email: string,
  type: "register" | "login" | "reset",
): Promise<ReturnPayload> => {
  try {
    if (!email) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: "Email address is required!",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const cooldownSeconds = await redis.ttl(`otp_cooldown:${normalizedEmail}`);

    if (cooldownSeconds > 0) {
      return {
        success: false,
        msg: "A code was already sent. Please check your inbox or wait before resending.",
        data: { alreadySent: true, retryAfterSeconds: cooldownSeconds },
      };
    }
    const existingUser = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
      select: { id: true },
    });
    if (type === "register" && existingUser) {
      return {
        success: false,
        msg: "This email is already registered. Please log in instead.",
        data: null,
      };
    }
    if ((type === "reset" || type === "login") && !existingUser) {
      return {
        success: false,
        msg: "No account found with this email.",
        data: null,
      };
    }
    let otp = (await redis.get<string>(`otp:${normalizedEmail}`))?.toString();
    if (!otp) {
      otp = crypto.randomInt(100000, 1000000).toString();
    }

    await redis.set(`otp_cooldown:${normalizedEmail}`, "1", { ex: 60 });
    await redis.set(`otp:${normalizedEmail}`, otp, { ex: OTP_TTL_SECONDS });

    const emailResult = await sendEmail(normalizedEmail, String(otp));
    if (!emailResult.success) {
      await redis.del(`otp_cooldown:${normalizedEmail}`);
      return emailResult;
    }
    if (!emailResult.success) {
      return emailResult;
    }

    return {
      success: true,
      msg: "OTP sent successfully! Please check your inbox.",
      data: {
        alreadySent: false,
        retryAfterSeconds: 60, // Fresh 60-second cooldown
      },
    };
  } catch (error: unknown) {
    if (error instanceof AppError && error.isOperational) {
      return { success: false, msg: error.message, data: null };
    }
    return {
      success: false,
      msg: "Failed To Send Email.",
      data: null,
    };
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
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: "Email and OTP are required!",
      });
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
  } catch (error: unknown) {
    if (error instanceof AppError && error.isOperational) {
      return { success: false, msg: error.message, data: null };
    }
    return {
      success: false,
      msg: "Something went wrong, please try again.",
      data: null,
    };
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
