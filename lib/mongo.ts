import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB;

if (!uri) {
  throw new Error("MONGODB_URI is not set");
}
if (!dbName) {
  throw new Error("MONGODB_DB is not set");
}

// Serverless invocations reuse the process, so the client promise is cached on
// globalThis. Without this, hot reload in dev and repeated invocations in
// production each open a new connection until Atlas refuses new ones.
const g = globalThis as unknown as { _mongoClientPromise?: Promise<MongoClient> };

export const clientPromise: Promise<MongoClient> =
  g._mongoClientPromise ?? (g._mongoClientPromise = new MongoClient(uri).connect());

export async function getDb() {
  const client = await clientPromise;
  return client.db(dbName);
}

