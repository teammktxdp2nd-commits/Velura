/* Apply database migrations from ./drizzle. Run: npm run db:migrate */
import { db } from "../src/db";

async function main() {
  if (process.env.DATABASE_URL) {
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    await migrate(db, { migrationsFolder: "./drizzle" });
  } else {
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await migrate(db as any, { migrationsFolder: "./drizzle" });
  }
  console.log("✓ Database is up to date");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
