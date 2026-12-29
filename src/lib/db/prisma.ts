import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

// NOTE: the generated client lives at <repo-root>/lib/generated/prisma
// (generator output in prisma/schema.prisma). It is created by
// `prisma generate` (postinstall) - it does not exist in this repo until
// you run `npm run db:generate`. See the SHIM header in that folder.
import { PrismaClient } from "../../../lib/generated/prisma/client";

export { Decimal } from "../../../lib/generated/prisma/internal/prismaNamespace";

/**
 * Global Prisma singleton - cached on `globalThis` in ALL environments.
 *
 * The legacy client only cached outside production, which caused
 * connection churn in serverless production. The Supabase pooled URL
 * (DATABASE_URL, port 6543) plus a small pool keeps connections bounded;
 * the pooler multiplexes them server-side.
 */
const globalForPrisma = globalThis as unknown as {
  __lilyPrisma?: PrismaClient;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and fill in the Supabase pooled connection string.",
    );
  }

  const pool = new Pool({
    connectionString,
    // Serverless instances are short-lived and numerous - keep each pool
    // tiny and let the Supabase pooler (transaction mode) do the fan-in.
    max: process.env.NODE_ENV === "production" ? 3 : 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma: PrismaClient =
  globalForPrisma.__lilyPrisma ?? createPrismaClient();

globalForPrisma.__lilyPrisma = prisma;

export default prisma;
