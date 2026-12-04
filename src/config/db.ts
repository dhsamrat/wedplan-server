
import { MongoClient } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is missing from environment variables");
}

// Shared MongoDB client for the entire backend
export const client = new MongoClient(MONGODB_URI);

// Shared WedPlan database
export const db = client.db("wedplan");

let isConnected = false;

export const connectDB = async () => {
  try {
    if (!isConnected) {
      await client.connect();
      await db.command({ ping: 1 });

      isConnected = true;
      console.log("MongoDB connected successfully!");
    }

    return db;
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    throw error;
  }
};

export const getDB = () => {
  if (!isConnected) {
    throw new Error("Database is not connected yet");
  }

  return db;
};
