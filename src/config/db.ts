import { Db, MongoClient } from "mongodb";
import "dotenv/config";
import dns from "node:dns";

if (!process.env.VERCEL) {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

function getMongoUri(): string {
  if (process.env.MONGODB_URI?.trim()) {
    return process.env.MONGODB_URI.trim();
  }

  const user = process.env.DB_USER?.trim();
  const password = process.env.DB_PASSWORD?.trim();

  if (!user || !password) {
    throw new Error(
      "MongoDB credentials are missing. Set MONGODB_URI or DB_USER and DB_PASSWORD.",
    );
  }

  return `mongodb+srv://${encodeURIComponent(user)}:${encodeURIComponent(password)}@cluster0.ndpwr4v.mongodb.net/`;
}

const DB_NAME = process.env.MONGODB_DB_NAME?.trim() || "red-pulse";

interface MongoGlobalCache {
  client: MongoClient | null;
  db: Db | null;
  connectPromise: Promise<Db> | null;
  isConnected: boolean;
}

const globalForMongo = globalThis as typeof globalThis & {
  __redpulseMongo?: MongoGlobalCache;
};

if (!globalForMongo.__redpulseMongo) {
  const mongoClient = new MongoClient(getMongoUri(), {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  // Track unexpected topology close so the next request knows connection is no longer active
  mongoClient.on("close", () => {
    if (globalForMongo.__redpulseMongo) {
      globalForMongo.__redpulseMongo.isConnected = false;
      globalForMongo.__redpulseMongo.connectPromise = null;
    }
  });

  globalForMongo.__redpulseMongo = {
    client: mongoClient,
    db: mongoClient.db(DB_NAME),
    connectPromise: null,
    isConnected: false,
  };
}

const cache = globalForMongo.__redpulseMongo;

export const client: MongoClient = cache.client!;
export const db: Db = cache.db!;

export async function connectToMongoDB(): Promise<Db> {
  if (cache.isConnected) {
    return db;
  }

  if (!cache.connectPromise) {
    cache.connectPromise = client
      .connect()
      .then(() => {
        cache.isConnected = true;
        console.log("MongoDB connected successfully!");
        return db;
      })
      .catch((error) => {
        cache.isConnected = false;
        cache.connectPromise = null;
        console.error("MongoDB connection failed:", error);
        throw error;
      });
  }

  return cache.connectPromise;
}