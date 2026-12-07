import { Request, Response, NextFunction, RequestHandler } from 'express';
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import S3 from "../config/S3.config";
import env from "../config/env";
// import { AuthRequest } from './types.ts';


export const wrap = (
    fn: (req: Request, res: Response, next: NextFunction) => any
): RequestHandler => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch((err) => next(err));
    };
};

// export const wrapAuth = (
//     fn: (req: AuthRequest, res: Response, next: NextFunction) => any
// ): RequestHandler => {
//     return (req, res, next) => {
//         Promise.resolve(fn(req as unknown as AuthRequest, res, next)).catch((err) => next(err));
//     };
// };