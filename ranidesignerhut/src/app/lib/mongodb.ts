import dns from "node:dns";
import mongoose from "mongoose";

// Resolve querySrv ECONNREFUSED on networks where local DNS cannot resolve SRV records
try {
  dns.setServers(["1.1.1.1", "8.8.8.8", "8.8.4.4"]);
} catch (error) {
  console.warn("Could not set custom DNS servers:", error);
}

const MONGODB_URI = process.env.MONGODB_URI!;

if (!MONGODB_URI) {
  throw new Error("Please define MONGODB_URI in .env");
}

let cached = (global as any).mongoose;

if (!cached) {
  cached = (global as any).mongoose = {
    conn: null,
    promise: null,
  };
}

export const connectDB = async () => {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    // Ensure DNS servers are applied before connecting
    try {
      dns.setServers(["8.8.8.8", "8.8.4.4"]);
    } catch { }

    cached.promise = mongoose
      .connect(MONGODB_URI, {
        dbName: "rani-jeweller",
      })
      .catch((err) => {
        cached.promise = null; // Reset so retries can succeed after failure
        throw err;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null; // Reset on error
    throw error;
  }

  return cached.conn;
};
