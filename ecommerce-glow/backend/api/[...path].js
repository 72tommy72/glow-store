/**
 * Serverless entry point: the Express application mounted on one catch-all
 * function. A catch-all (rather than a single file plus a rewrite) is what keeps
 * the request path intact, so Express still sees /product and /order rather
 * than the function's own file path. `npm run build` compiles src/ to dist/
 * first, and the compiled app is created once per warm instance so the MongoDB
 * connection is reused instead of reopened on every request.
 */
import serverless from "serverless-http";
import { createApp } from "../dist/src/app.js";
import { connectDB } from "../dist/src/config/database.js";
import { assertRequiredEnv } from "../dist/src/config/env.js";

let handler = null;

const bootstrap = async () => {
    assertRequiredEnv();
    await connectDB();
    handler = serverless(createApp());
};

export default async (req, res) => {
    if (!handler) await bootstrap();
    return handler(req, res);
};
