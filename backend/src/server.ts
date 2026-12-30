import express from "express";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth";
import { UserRouter } from "./routes/users.route";
import { UserController } from "./controllers/users.controllers";
import cors from "cors";
import { isAllowedWebOrigin } from "./lib/origins";
import env from "./config/env";

export const app = express();

// Development only: "expo start --tunnel" strips the Cookie header, so the app also sends its
// session as x-dev-cookie (see frontend/src/lib/tunnel-fetch.ts). Never enabled in production.
const restoreTunnelCookie: express.RequestHandler = (req, _res, next) => {
    const cookie = req.headers["x-dev-cookie"];
    if (typeof cookie === "string" && !req.headers.cookie) req.headers.cookie = cookie;
    next();
};
if (env.NODE_ENV === "development") app.use(restoreTunnelCookie);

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