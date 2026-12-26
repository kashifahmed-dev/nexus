export interface DeviceImageItem {
  imageId: string;
  deviceId: string;
  deviceName?: string;
  size?: number | null;
  createdAt: string;
  base64?: string | null;
  isDeleted?: boolean;
  error?: string | null;
}

export interface ImageFeedback {
  type: "success" | "error";
  msg: string;
}

export const DELETE_BATCH_LIMIT = 50;
