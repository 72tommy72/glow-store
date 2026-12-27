// npm run reset: drop the database and load the Glow catalogue again.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { backend, frontend, startDatabase, seedCatalogue, envValue, log } from './_shared.mjs';

await startDatabase();

const uri = envValue(join(backend, '.env'), 'MONGODB_URI');
if (!uri) {
    console.error('\n! MONGODB_URI is missing from ecommerce-glow/backend/.env');
    process.exit(1);
}

log('Dropping the database');
const require = createRequire(join(frontend, 'package.json'));
const { MongoClient } = require('mongodb');
const client = new MongoClient(uri);
await client.connect();
await client.db().dropDatabase();
await client.close();

seedCatalogue();

log('Database reset. npm run dev when you are ready.');
