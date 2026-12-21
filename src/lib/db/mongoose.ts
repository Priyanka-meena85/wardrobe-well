import "server-only";
import mongoose from "mongoose";
import { getServerEnv } from "@/config/env";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

/*
 * Reuse one connection per server process. In development, hot reload
 * re-evaluates modules, so the cache lives on globalThis.
 */
const globalForMongoose = globalThis as typeof globalThis & {
  __wwMongoose?: MongooseCache;
};

const cache: MongooseCache = (globalForMongoose.__wwMongoose ??= {
  conn: null,
  promise: null,
});

mongoose.set("strictQuery", true);

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cache.conn && mongoose.connection.readyState === 1) return cache.conn;
  if (cache.conn && mongoose.connection.readyState !== 1) {
    cache.conn = null;
    cache.promise = null;
  }

  if (!cache.promise) {
    const env = getServerEnv();
    cache.promise = mongoose.connect(env.MONGODB_URI, {
      dbName: env.MONGODB_DB_NAME,
      bufferCommands: false,
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 10_000,
      // Indexes are created explicitly by `npm run db:setup`, never on app boot in production.
      autoIndex: env.NODE_ENV !== "production",
    });
  }

  try {
    cache.conn = await cache.promise;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
  return cache.conn;
}

export async function disconnectFromDatabase() {
  if (cache.conn) {
    await cache.conn.disconnect();
  }
  cache.conn = null;
  cache.promise = null;
}

/** Lightweight health probe used by /api/v1/health. */
export async function pingDatabase(): Promise<boolean> {
  const conn = await connectToDatabase();
  const db = conn.connection.db;
  if (!db) return false;
  const result = await db.admin().ping();
  return result?.ok === 1;
}
