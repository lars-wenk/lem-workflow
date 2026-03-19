export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details: Record<string, unknown> | undefined;

  constructor(input: {
    message: string;
    statusCode: number;
    code: string;
    details?: Record<string, unknown>;
  }) {
    super(input.message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
    this.statusCode = input.statusCode;
    this.code = input.code;
    this.details = input.details;
  }
}
