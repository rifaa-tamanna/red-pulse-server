
import { Db, MongoClient } from "mongodb";
import "dotenv/config";
import dns from "node:dns";

if (!process.env.VERCEL) {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

function getMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();

  if (uri) {
    return uri;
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
  client: MongoClient;
  db: Db;
  connectPromise: Promise<Db> | null;
  isConnected: boolean;
}

const globalForMongo = globalThis as typeof globalThis & {
  __redpulseMongo?: MongoGlobalCache;
};

if (!globalForMongo.__redpulseMongo) {
  const mongoClient = new MongoClient(getMongoUri(), {
    maxPoolSize: 10,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  const database = mongoClient.db(DB_NAME);

  globalForMongo.__redpulseMongo = {
    client: mongoClient,
    db: database,
    connectPromise: null,
    isConnected: false,
  };

  mongoClient.on("close", () => {
    const cache = globalForMongo.__redpulseMongo;

    if (cache) {
      cache.isConnected = false;
      cache.connectPromise = null;
      console.warn("MongoDB connection closed.");
    }
  });
}

const cache = globalForMongo.__redpulseMongo;

export const client = cache.client;
export const db = cache.db;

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
      .catch((error: unknown) => {
        cache.isConnected = false;
        cache.connectPromise = null;

        console.error("MongoDB connection failed:", error);

        throw error;
      });
  }

  return cache.connectPromise;
}
