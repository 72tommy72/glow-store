/**
 * Serverless entry point: the Express application mounted on a single function.
 * `npm run build` compiles src/ to dist/ first, so this file only wires the
 * compiled app into a request handler and keeps one instance (and one database
 * connection) across warm invocations.
 *
 * The host rewrites every path onto this one file, so the original path arrives
 * as a query parameter and is put back before the app sees the request; without
 * that, Express would route everything to "/api/index.js" and 404 the rest.
 */
import { createApp } from "../dist/src/app.js";
import { connectDB } from "../dist/src/config/database.js";
import { assertRequiredEnv } from "../dist/src/config/env.js";

let app = null;

const restorePath = (req) => {
    const url = req.url ?? "/";
    const mark = url.indexOf("?");
    if (mark === -1) return;
    const params = new URLSearchParams(url.slice(mark + 1));
    const original = params.get("path");
    if (original === null) return;
    params.delete("path");
    const rest = params.toString();
    req.url = `/${original}${rest ? `?${rest}` : ""}`;
};

const bootstrap = async () => {
    assertRequiredEnv();
    await connectDB();
    app = createApp();
};

export default async (req, res) => {
    restorePath(req);
    if (!app) await bootstrap();
    return app(req, res);
};
