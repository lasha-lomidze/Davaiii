import { auth } from "./auth";
import { Request } from "express";

type AuthSession = typeof auth.$Infer.Session;

export interface AuthRequest extends Request {
    user: AuthSession["user"];
    session: AuthSession["session"];
}