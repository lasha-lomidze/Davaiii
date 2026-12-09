import { Router } from "express";
import { UserController } from "../controllers/users.controllers";


export const UserRouter = Router();

UserRouter.get("/me", UserController.getAuthenticatedUser);

