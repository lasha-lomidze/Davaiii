import { Request, Response, NextFunction, RequestHandler } from 'express';
import { AuthRequest } from './types';


export const wrap = (
    fn: (req: Request, res: Response, next: NextFunction) => any
): RequestHandler => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch((err) => next(err));
    };
};

export const wrapAuth = (
    fn: (req: AuthRequest, res: Response, next: NextFunction) => any
): RequestHandler => {
    return (req, res, next) => {
        Promise.resolve(fn(req as unknown as AuthRequest, res, next)).catch((err) => next(err));
    };
};