import express, { type Express, type RequestHandler } from "express";
import type { IncomingMessage, ServerResponse } from "node:http";
import { connectDB } from "./config/database.js";
import { assertRequiredEnv } from "./config/env.js";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import swaggerDocument from "../docs/index.js";
import { env } from "./config/env.js";
import { registerRoutes } from "./routes/index.js";
import { corsMiddleware } from "./middleware/cors.middleware.js";
import { requestId, securityHeaders } from "./middleware/security.middleware.js";
import { globalErrorHandler, notFoundHandler } from "./middleware/error.middleware.js";

/** Stripe needs the raw body, so the webhook route skips the json parser. */
const RAW_BODY_ROUTES = ["/order/webhook"];

const jsonBodyParser = (): RequestHandler => {
    const parser = express.json();

    return (req, res, next) => {
        if (RAW_BODY_ROUTES.includes(req.originalUrl)) return next();
        return parser(req, res, next);
    };
};

/**
 * Builds a fully configured express application.
 * Both the standalone server and the serverless entry point use it,
 * so the middleware order can never drift between environments.
 */
export const createApp = (): Express => {
    const app = express();

    app.disable("x-powered-by");
    app.use(requestId);
    app.use(securityHeaders);
    app.use(morgan(env.nodeEnv === "dev" ? "dev" : "combined"));

    // must run before the routes so preflight requests never hit the 404 handler
    app.use(corsMiddleware);

    app.get("/", (req, res) => {
        res.json({ message: "✅ E-commerce API is working!" });
    });

    // stripe verifies the signature against the untouched payload
    app.use("/order/webhook", express.raw({ type: "*/*" }));
    app.use(jsonBodyParser());

    registerRoutes(app);

    app.use("/swagger-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

    app.use("/*", notFoundHandler);
    app.use(globalErrorHandler);

    return app;
};

/*
 * Default export for hosts that treat this module as the server entry point.
 * Vercel's Node builder picks src/app as the function and requires a default
 * export that is a request listener; this is that listener. It boots the app
 * (and the database connection) once per warm instance and then reuses it.
 */
let serverApp: Express | null = null;

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (!serverApp) {
        assertRequiredEnv();
        await connectDB();
        serverApp = createApp();
    }
    /*
     * The host rewrites every path onto this one entry, so the requested path
     * arrives as the `path` query parameter. Put it back before Express routes,
     * or every request would be answered as "/api/index.js".
     */
    const url = req.url ?? "/";
    const mark = url.indexOf("?");
    if (mark !== -1) {
        const params = new URLSearchParams(url.slice(mark + 1));
        const original = params.get("path");
        if (original !== null) {
            params.delete("path");
            const rest = params.toString();
            req.url = `/${original}${rest ? `?${rest}` : ""}`;
        }
    }
    serverApp(req as never, res as never);
}
