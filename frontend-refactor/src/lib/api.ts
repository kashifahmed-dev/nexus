import { useAuthStore } from "@/store/userData.store";

const BASE_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:3100";

type EndPoints =
  | "/auth/login"
  | "/auth/register"
  | "/auth/send-otp"
  | "/auth/reset-password"
  | "/devices/pairing-code"
  | "/devices/pin"
  | "/devices/pairing-status"
  | "/devices"
  | "/devices/unlock-device"
  | "/devices/lock-device"
  | "/devices/forgot-pin/send-otp"
  | "/devices/forgot-pin/reset"
  | "/devices/settings"
  | "/devices/get-images"
  | `/devices/images${string}`
  | "/devices/revoke"
  | "/chat/sessions"
  | `/chat/${string}`
  | "/mcp/token"
  | "/mcp/refresh";

type ApiData = {
  method: "POST" | "GET" | "DELETE" | "QUERY";
  headers?: {
    Content_Type: "application/json" | "image/png";
    Authorization?: string;
  };
  body?: {
    email?: string;
    password?: string;
    name?: string;
    otp?: string;
    type?: "register" | "login" | "reset";
    [key: string]: unknown;
  } | null;
};

export async function apiRequest<T = unknown>(
  endpoint: EndPoints,
  options: ApiData = { method: "GET" },
): Promise<{ success: boolean; data?: T | null; msg?: string }> {
  const token = useAuthStore.getState().token;

  const headers: HeadersInit = {
    "Content-Type": options.headers?.Content_Type ?? "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  try {
    const urlToFetch = `${BASE_URL}/api${endpoint}`;

    const res = await fetch(urlToFetch, {
      method: options.method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    if (res.status === 401 && typeof window !== "undefined") {
      useAuthStore.getState().logout();
    }
    return await res.json();
  } catch (err) {
    return {
      success: false,
      msg:
        err instanceof Error
          ? err.message
          : "Network request failed. Is the backend running?",
    };
  }
}
