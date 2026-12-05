import { MongoClient } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI;
const DATABASE_NAME = "indica";

let clientPromise;

function createClientPromise() {
  if (!MONGODB_URI) return Promise.reject(new Error("MONGODB_URI is required."));

  const client = new MongoClient(MONGODB_URI, {
    appName: "indica-ai",
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });
  return client.connect();
}

export async function getMongoDb() {
  if (!MONGODB_URI) throw new Error("MONGODB_URI is required.");

  if (process.env.NODE_ENV === "development") {
    global._indicaMongoClientPromise ||= createClientPromise();
    clientPromise = global._indicaMongoClientPromise;
  } else {
    clientPromise ||= createClientPromise();
  }

  const client = await clientPromise;
  return client.db(DATABASE_NAME);
}
