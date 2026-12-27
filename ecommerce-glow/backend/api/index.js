/**
 * Serverless entry point: the Express application mounted on a single function.
 * `npm run build` compiles src/ to dist/ first, so this file only wires the
 * compiled app into a request handler and keeps one instance (and one database
 * connection) across warm invocations. An Express app is itself a (req, res)
 * listener, so nothing else is needed to adapt it.
 */
import { createApp } from "../dist/src/app.js";
import { connectDB } from "../dist/src/config/database.js";
import { assertRequiredEnv } from "../dist/src/config/env.js";

let app = null;

const bootstrap = async () => {
    assertRequiredEnv();
    await connectDB();
    app = createApp();
};

export default async (req, res) => {
    console.log("GLOW-PATH", req.method, req.url, req.headers["x-vercel-original-path"] ?? "-");
    if (!app) await bootstrap();
    return app(req, res);
};
