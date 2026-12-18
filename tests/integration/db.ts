import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import { resetServerEnvCache } from "@/config/env";
import { connectToDatabase, disconnectFromDatabase } from "@/lib/db/mongoose";

let server: MongoMemoryReplSet | undefined;

/** Boots an in-memory replica set (matches Atlas: transactions available) and connects the app to it. */
export async function startTestDatabase() {
  server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = server.getUri();
  process.env.MONGODB_DB_NAME = "wardrobewell_test";
  process.env.AUTH_SECRET = "integration-secret-integration-secret-12";
  resetServerEnvCache();
  await connectToDatabase();
  // Build indexes before tests so unique constraints are enforced.
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}

export async function stopTestDatabase() {
  await disconnectFromDatabase();
  await server?.stop();
}

export async function clearCollections() {
  await Promise.all(Object.values(mongoose.models).map((m) => m.deleteMany({})));
}
