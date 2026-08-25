import dotenv from "dotenv";
import path from "path";

// Load environment variables from packages/database/.env
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

import { Pool } from "pg";

async function main() {
  console.log("Direct PG test. Using DATABASE_URL:", process.env.DATABASE_URL);
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });
  
  try {
    const res = await pool.query("SELECT NOW()");
    console.log("Success! Server time:", res.rows[0]);
  } catch (error) {
    console.error("Direct connection failed with error:");
    console.error(error);
  } finally {
    await pool.end();
  }
}

main();
