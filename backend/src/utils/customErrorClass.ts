import { ValidationErrorPayload } from "./types.js";

export const ERROR_STATUS_MAP = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  DB_UNAVAILABLE: 503,
} as const;
type ErrorStatusTypes = keyof typeof ERROR_STATUS_MAP;
// type ErrorStatusCode = (typeof ERROR_STATUS_MAP)[ErrorStatusTypes];

type AppErrorOptions = {
  message: string;
  errorStatus: ErrorStatusTypes;
  isOperational?: boolean;
};
export type AppErrorJSON = {
  errorStatus: ErrorStatusTypes;
  message: string;
  code: number;
};
export class AppError extends Error {
  public readonly errorStatus: ErrorStatusTypes = "INTERNAL_ERROR";
  public readonly isOperational: boolean = true;
  public readonly code: number = ERROR_STATUS_MAP[this.errorStatus] ?? 500;

  constructor({ errorStatus, message, isOperational }: AppErrorOptions) {
    super(message);
    this.name = "AppError";
    this.errorStatus = errorStatus;
    this.code = errorStatus ? ERROR_STATUS_MAP[errorStatus] : 500;
    this.isOperational = isOperational ?? this.code < 500;
    Object.setPrototypeOf(this, new.target.prototype);
  }
  public toJSON(): AppErrorJSON {
    return {
      errorStatus: this.errorStatus,
      message: this.message,
      code: this.code,
    };
  }
}

export class ValidationError extends Error {
  public readonly ok = false as const;
  public readonly error: ValidationErrorPayload["error"];
  public readonly error_description: ValidationErrorPayload["error_description"];
  constructor(payload: ValidationErrorPayload) {
    super(payload.error);
    this.name = "ClientValidationError";
    this.error = payload.error;
    this.error_description = payload.error_description;

    Object.setPrototypeOf(this, new.target.prototype);
  }
  public toJSON(): ValidationErrorPayload {
    return {
      ok: this.ok,
      error: this.error,
      error_description: this.error_description,
    } as ValidationErrorPayload;
  }
}
