import mongoose, { type Model, type Schema } from "mongoose";

/**
 * Register a model once per process. Next.js hot reload re-evaluates model
 * files, and Mongoose throws if a model name is compiled twice.
 *
 * The casts are deliberate: passing a bare `Schema` into `mongoose.model<T>()`
 * makes Mongoose 9's generic inference exhaust the TypeScript heap.
 */
export function defineModel<T>(name: string, schema: Schema): Model<T> {
  const existing = mongoose.models[name];
  if (existing) return existing as unknown as Model<T>;
  return mongoose.model(name, schema) as unknown as Model<T>;
}

/** Lowercase URL slug: letters, numbers and single hyphens. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
