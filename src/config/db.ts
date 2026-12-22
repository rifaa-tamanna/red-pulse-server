// import { MongoClient } from "mongodb";
// import "dotenv/config";
// import dns from "node:dns";

// dns.setServers(["8.8.8.8", "8.8.4.4"]);

// const client = new MongoClient(
//   `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.ndpwr4v.mongodb.net/`
// );

// export async function connectToMongoDB() {
//   try {
//     await client.connect();
//     console.log("MongoDB connected successfully!");
//     return client.db("usersDB");
//   } catch (error) {
//     console.error("MongoDB connection failed:", error);
//     throw error;
//   }
// }

// export const db = client.db("usersDB")



import { MongoClient } from "mongodb";
import "dotenv/config";
import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

export const client = new MongoClient(
  `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.ndpwr4v.mongodb.net/`
);

export const db = client.db("red-pulse");

export async function connectToMongoDB() {
  try {
    await client.connect();

    console.log("MongoDB connected successfully!");

    return db;
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    throw error;
  }
}
