import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "../db/db";
import * as schema from "../db/schema";
import env from "../config/env";
import { expo } from "@better-auth/expo";
import { isAllowedWebOrigin, WEB_ORIGINS } from "./origins";

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg",
        usePlural: true,
        schema: schema,
    }),
    emailAndPassword: {
        enabled: true,
        minPasswordLength: env.NODE_ENV === "production" ? 8 : 1,
    },
    // Lets the iOS / Android app through the origin check (it has no browser Origin header).
    plugins: [expo()],
    trustedOrigins: (request) => {
        const origin = request?.headers.get("origin");
        const extra = origin && isAllowedWebOrigin(origin) ? [origin] : [];
        return [...WEB_ORIGINS, "frontend://", ...extra];
    },
});