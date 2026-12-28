import { createPool, seed } from "./db.mjs";

const pool = createPool();
try {
  await seed(pool);
} finally {
  await pool.end();
}
