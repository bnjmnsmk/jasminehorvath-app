// The MongoDB side of /api/archive. The connection string is the Worker
// secret MONGODB_URI (locally: .dev.vars, which git ignores), never in code.

import { MongoClient } from "mongodb";

const DATABASE = "Jasminhorvath";
const COLLECTION = "archive";

/**
 * Every project, most important first. A Worker can't keep a connection
 * open between requests, so each call connects and closes again; the edge
 * cache in archive.ts keeps that rare.
 */
export async function loadProjects(env: Env): Promise<unknown[]> {
  if (!env.MONGODB_URI) throw new Error("MONGODB_URI is not set");
  const client = new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    return await client.db(DATABASE).collection(COLLECTION).find().sort({ importance: 1 }).toArray();
  } finally {
    await client.close();
  }
}
