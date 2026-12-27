// npm run setup: install both sides, create the env files, start the database
// and load the Glow catalogue. Safe to run again.
import { backend, frontend, install, ensureEnv, startDatabase, seedCatalogue, log, OWNER, PORTS } from './_shared.mjs';

const major = Number(process.versions.node.split('.')[0]);
if (major < 22) {
    console.error(`\n! Node 22 or newer is required, this is ${process.versions.node}`);
    process.exit(1);
}

install(backend);
install(frontend);
ensureEnv();
await startDatabase();
seedCatalogue();

log('Ready');
console.log(`
  API        http://localhost:${PORTS.api}
  Storefront http://localhost:${PORTS.web}   (admin at /admin)
  Database   mongodb://localhost:${PORTS.db}/glow

  Owner account: ${OWNER.email} / ${OWNER.password}

  Next: npm run dev
`);
