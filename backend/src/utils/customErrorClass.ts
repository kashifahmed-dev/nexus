import { ValidationErrorPayload } from "./types.js";

export class AppError extends Error {
  constructor(
    public statusCode: number = 500,
    message: string = "[APPERROR] Something Went Wrong",
  ) {
    super(message);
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
  toJSON(): ValidationErrorPayload {
    return {
      ok: this.ok,
      error: this.error,
      error_description: this.error_description,
    } as ValidationErrorPayload;
  }
}
