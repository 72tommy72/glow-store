// npm run dev: start the API and the storefront together, one Ctrl+C stops both.
import { spawn, spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { backend, frontend, startDatabase, log, PORTS } from './_shared.mjs';

const windows = process.platform === 'win32';
await startDatabase();

let stopping = false;
function stop(code) {
    if (stopping) return;
    stopping = true;
    process.exitCode = code;
    for (const child of children) {
        if (windows) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
        else {
            try { process.kill(-child.pid, 'SIGTERM'); } catch { /* already gone */ }
        }
    }
}

const children = [['api', backend], ['web', frontend]].map(([name, folder]) => {
    const child = spawn('npm run dev', { cwd: folder, shell: true, detached: !windows, stdio: ['ignore', 'pipe', 'pipe'] });
    for (const stream of [child.stdout, child.stderr]) {
        createInterface({ input: stream }).on('line', (line) => console.log(`[${name}] ${line}`));
    }
    child.on('exit', (code) => {
        if (stopping) return;
        console.error(`[${name}] stopped (exit code ${code}): stopping the other`);
        stop(code || 1);
    });
    return child;
});

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

log(`API on http://localhost:${PORTS.api}, storefront on http://localhost:${PORTS.web}`);
