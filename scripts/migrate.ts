import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDb } from "../src/server/db/client";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

async function main(databaseUrl: string) {
  const { db, pool } = createDb(databaseUrl);
  try {
    await migrate(db, { migrationsFolder: "drizzle" });
    console.log("✓ migrations applied");
  } finally {
    await pool.end();
  }
}

main(url).catch((error) => {
  console.error(error);
  process.exit(1);
});
