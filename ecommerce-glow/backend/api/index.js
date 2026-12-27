/**
 * Serverless entry point: the Express application mounted on a single function.
 * `npm run build` compiles src/ to dist/ first, so this file only wires the
 * compiled app into a request handler and keeps one instance (and one database
 * connection) across warm invocations.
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
    console.log("GLOW-PATH", req.method, req.url, req.headers["x-vercel-original-path"] ?? "-");
    if (!handler) await bootstrap();
    return handler(req, res);
};
