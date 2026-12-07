
export class ServerError extends Error {
    public readonly statusCode: number;
    public readonly isOperational: boolean;

    constructor(message: string, statusCode: number, isOperational = true) {
        super(message);
        Object.setPrototypeOf(this, new.target.prototype);
        this.statusCode = statusCode;
        this.isOperational = isOperational;

        Error.captureStackTrace(this, this.constructor);
    }
}

export class ServiceError extends Error {
    public readonly code: string;

    constructor(message: string, code: string) {
        super(message);
        Object.setPrototypeOf(this, new.target.prototype);
        this.code = code;
        Error.captureStackTrace(this, this.constructor);
    }
}

export class UnauthorizedError extends ServerError {
    constructor(message = 'Unauthorized') {
        super(message, 401);
    }
}

export class BadRequestError extends ServerError {
    constructor(message = 'Bad Request') {
        super(message, 400);
    }
}
