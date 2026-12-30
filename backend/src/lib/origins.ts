import env from "../config/env";

/** Websites allowed to call the API with cookies. */
export const WEB_ORIGINS = ["http://localhost:8081"]; // TODO: add your deployed web origin(s) too

// Development only: the Expo dev server opened from a phone on the same private network.
const LAN_DEV_ORIGIN = /^http:\/\/(192\.168\.\d{1,3}|10\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3})\.\d{1,3}:8081$/;

export function isAllowedWebOrigin(origin: string) {
    return WEB_ORIGINS.includes(origin) || (env.NODE_ENV === "development" && LAN_DEV_ORIGIN.test(origin));
}
