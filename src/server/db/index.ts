import "server-only";
import { env } from "@/env";
import { createDb, type Db } from "./client";

// Reuse one pool across dev hot-reloads.
const globalForDb = globalThis as unknown as { __db?: Db };
export const db = globalForDb.__db ?? createDb(env.DATABASE_URL).db;
if (process.env.NODE_ENV !== "production") globalForDb.__db = db;
