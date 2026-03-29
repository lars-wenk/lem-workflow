export class AppError extends Error {
    statusCode;
    code;
    details;
    constructor(input) {
        super(input.message);
        this.name = new.target.name;
        Object.setPrototypeOf(this, new.target.prototype);
        this.statusCode = input.statusCode;
        this.code = input.code;
        this.details = input.details;
    }
}
