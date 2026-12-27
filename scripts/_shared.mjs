// Shared helpers for setup / dev / reset. No dependencies: plain Node.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { createConnection } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = dirname(dirname(fileURLToPath(import.meta.url)));
export const backend = join(root, 'ecommerce-glow', 'backend');
export const frontend = join(root, 'glow-storefront');

export const PORTS = { web: 5203, api: 3103, db: 27020 };
export const OWNER = { email: 'owner@glow.local', password: 'Glow1234' };

export const log = (text) => console.log(`\n> ${text}`);
export const die = (text) => { console.error(`\n! ${text}`); process.exit(1); };

export function run(command, args, cwd, extraEnv = {}) {
    const result = spawnSync(command, args, {
        cwd,
        stdio: 'inherit',
        shell: process.platform === 'win32',
        env: { ...process.env, ...extraEnv },
    });
    if (result.status !== 0) die(`${command} ${args.join(' ')} failed in ${cwd}`);
}

export function install(folder) {
    const hasLock = existsSync(join(folder, 'package-lock.json'));
    log(`Installing ${folder === backend ? 'API' : 'storefront'} (${hasLock ? 'npm ci' : 'npm install'})`);
    run('npm', hasLock ? ['ci', '--no-audit', '--no-fund'] : ['install', '--no-audit', '--no-fund'], folder);
}

/** Reads one key out of a .env file, or undefined. */
export function envValue(file, key) {
    if (!existsSync(file)) return undefined;
    const line = readFileSync(file, 'utf8').split(/\r?\n/).find((row) => row.startsWith(`${key}=`));
    return line ? line.slice(key.length + 1).trim() : undefined;
}

/**
 * Creates the two env files once. The API one gets a random SECRET_KEY and the
 * local URLs; the storefront one points at the local API. The examples stay
 * untouched for deployments.
 */
export function ensureEnv() {
    const apiEnv = join(backend, '.env');
    if (existsSync(apiEnv)) {
        log('Keeping existing ecommerce-glow/backend/.env');
    } else {
        const example = join(backend, '.env.example');
        if (!existsSync(example)) die(`Missing ${example}`);
        let text = readFileSync(example, 'utf8');
        const replace = (key, value) => {
            text = text.replace(new RegExp(`^${key}=.*$`, 'm'), `${key}=${value}`);
        };
        replace('SECRET_KEY', randomBytes(32).toString('hex'));
        replace('NODE_ENV', 'development');
        replace('FRONTEND_URL', `http://localhost:${PORTS.web}`);
        replace('ALLOWED_ORIGINS', `http://localhost:${PORTS.web}`);
        replace('APP_BASE_URL', `http://localhost:${PORTS.api}`);
        replace('CONFIRM_EMAIL_REDIRECT_URL', `http://localhost:${PORTS.web}/confirm-email`);
        writeFileSync(apiEnv, text);
        log('Created ecommerce-glow/backend/.env from .env.example');
    }

    const webEnv = join(frontend, '.env.local');
    if (existsSync(webEnv)) {
        log('Keeping existing glow-storefront/.env.local');
    } else {
        const example = join(frontend, '.env.example');
        if (!existsSync(example)) die(`Missing ${example}`);
        const text = readFileSync(example, 'utf8')
            .replace(/^VITE_API_URL=.*$/m, `VITE_API_URL=http://localhost:${PORTS.api}`);
        writeFileSync(webEnv, text);
        log('Created glow-storefront/.env.local from .env.example');
    }
}

export function hasDocker() {
    const result = spawnSync('docker', ['--version'], { stdio: 'ignore', shell: process.platform === 'win32' });
    return result.status === 0;
}

const canConnect = (port) => new Promise((resolve) => {
    const socket = createConnection({ host: '127.0.0.1', port });
    socket.setTimeout(1500);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('timeout', () => { socket.destroy(); resolve(false); });
    socket.once('error', () => resolve(false));
});

export async function startDatabase() {
    if (await canConnect(PORTS.db)) {
        log(`Database already running on port ${PORTS.db}`);
        return;
    }
    if (!hasDocker()) {
        die(`No database on port ${PORTS.db} and Docker is not available.\n  Start Docker Desktop, or point MONGODB_URI in ecommerce-glow/backend/.env at a MongoDB you run yourself.`);
    }
    log(`Starting the database (docker compose up -d --wait db), port ${PORTS.db}`);
    run('docker', ['compose', 'up', '-d', '--wait', 'db'], root);
    for (let attempt = 0; attempt < 30; attempt += 1) {
        if (await canConnect(PORTS.db)) return;
        await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    die(`The database container started but port ${PORTS.db} never answered.`);
}

/** The catalogue seed that lives in the storefront, run against the local database. */
export function seedCatalogue(extraArgs = []) {
    const uri = envValue(join(backend, '.env'), 'MONGODB_URI');
    if (!uri) die('MONGODB_URI is missing from ecommerce-glow/backend/.env');
    log('Loading the Glow catalogue (glow-storefront/scripts/seed-glow.mjs)');
    run('npm', ['run', 'seed', '--', `--owner=${OWNER.email}`, `--owner-password=${OWNER.password}`, ...extraArgs], frontend, { MONGODB_URI: uri });
}
