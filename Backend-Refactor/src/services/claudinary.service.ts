import { v2 as cloudinary } from "cloudinary";
import { env } from "../../configs/env.config.js";

cloudinary.config({
  cloud_name: env.CLOUDINARY_NAME,
  api_key: env.CLOUDINARY_API,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

export async function uploadScreenshotToCloudinary(
  base64Data: string,
): Promise<string> {
  try {
    const dataUri = base64Data.startsWith("data:")
      ? base64Data
      : `data:image/png;base64,${base64Data}`;
    const res = await cloudinary.uploader.upload(dataUri, {
      folder: "nexus_screenshots",
      resource_type: "image",
    });
    return res.secure_url;
  } catch (err) {
    console.error("[CLOUDINARY ERROR]:", err);
    return "";
  }
}
