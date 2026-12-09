import { wrapAuth } from "../lib/helpers";
import { AuthRequest } from "../lib/types";
import { Response, NextFunction } from "express";

const getAuthenticatedUser = wrapAuth((req: AuthRequest, res: Response, next: NextFunction) => {
    res.status(200).json({ user: req.user });
});

export const UserController = { getAuthenticatedUser };