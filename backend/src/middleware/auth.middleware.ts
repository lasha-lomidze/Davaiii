import type { Request, Response, NextFunction } from "express";
import { auth } from "../lib/auth";
import { fromNodeHeaders } from "better-auth/node";
import { wrap } from '../lib/helpers';
// import { AuthRequest } from "../lib/types";
// import { UnauthorizedError } from "../lib/Errors";

// export const authMiddleware = wrap(async (req: Request, res: Response, next: NextFunction) => {
//     const authHeader = await auth.api.getSession({
//         headers: fromNodeHeaders(req.headers)
//     });
//     if (!authHeader) throw new UnauthorizedError();

//    Object.assign(req, {
//         user: authHeader.user,
//         session: authHeader.session
//     }) as AuthRequest;

//     next();
// })