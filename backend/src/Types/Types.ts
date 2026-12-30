export type ReturnPayload<T = any> = {
  success: boolean;
  msg: string;
  data: T;
  error?: string;
};
