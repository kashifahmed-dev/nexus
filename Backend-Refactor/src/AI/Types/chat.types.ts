// 1. Roles & Message Structure
export type Role = "user" | "assistant" | "system";

export interface ChatMessageType {
  role: Role;
  content: string;
  image?: string;
  imageBase64?: string;
}
