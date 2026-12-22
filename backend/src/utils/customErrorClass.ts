export class AppError extends Error {
  constructor(
    public statusCode: number = 500,
    message: string = "[APPERROR] Something Went Wrong",
  ) {
    super(message);
  }
}
