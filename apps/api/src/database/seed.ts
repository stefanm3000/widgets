import { Pool } from "pg";

import { createDatabase } from "./client.js";
import { secureDatabaseUrl } from "./connection-string.js";
import { seedDatabase } from "./seeding.js";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required");

const pool = new Pool({ connectionString: secureDatabaseUrl(databaseUrl) });

try {
  await seedDatabase(createDatabase(pool));
} finally {
  await pool.end();
}
