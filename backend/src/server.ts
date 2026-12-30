import express from "express";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth";
import { UserRouter } from "./routes/users.route";
import { UserController } from "./controllers/users.controllers";
import cors from "cors";
import { isAllowedWebOrigin } from "./lib/origins";

export const app = express();
app.use(cors({
    origin: (origin, done) => done(null, !!origin && isAllowedWebOrigin(origin)),
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));
app.all('/api/auth/{*any}', toNodeHandler(auth));
app.use(express.json({ limit: '10mb' }));




const ApiRouter = express.Router();
ApiRouter.use('/users', UserRouter);
ApiRouter.use('/users', UserRouter);


app.use('/api/v1', ApiRouter);