import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Pool } = pg;
const here = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(here, "../..");

export function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required");
  return new Pool({
    connectionString,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
    max: Number(process.env.DATABASE_POOL_MAX || 10)
  });
}

export async function migrate(pool = createPool()) {
  await pool.query(`create table if not exists schema_migrations (
    filename text primary key,
    applied_at timestamptz not null default now()
  )`);
  const dir = path.join(repoRoot, "db/migrations");
  const files = (await fs.readdir(dir)).filter(name => name.endsWith(".sql")).sort();
  for (const file of files) {
    const existing = await pool.query("select filename from schema_migrations where filename = $1", [file]);
    if (existing.rowCount) continue;
    const sql = await fs.readFile(path.join(dir, file), "utf8");
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query(sql);
      await client.query("insert into schema_migrations(filename) values ($1)", [file]);
      await client.query("commit");
      console.log(`Applied ${file}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  }
}

export async function seed(pool = createPool()) {
  const sql = await fs.readFile(path.join(repoRoot, "db/seeds.sql"), "utf8");
  await pool.query(sql);
  console.log("Seeded PawBid reference data");
}
