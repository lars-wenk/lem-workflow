import { AppError } from "./app-error.js";
export function registerErrorHandler(app) {
    app.setErrorHandler((error, request, reply) => {
        if (error instanceof AppError) {
            request.log.warn({ err: error, code: error.code }, error.message);
            void reply.status(error.statusCode).send({
                error: {
                    code: error.code,
                    message: error.message,
                    details: error.details ?? {}
                }
            });
            return;
        }
        request.log.error({ err: error }, "Unhandled lem-workflow error.");
        void reply.status(500).send({
            error: {
                code: "internal_error",
                message: "An unexpected error occurred."
            }
        });
    });
}
