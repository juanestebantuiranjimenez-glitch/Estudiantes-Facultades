const mongoose = require("mongoose");

const DEFAULT_URI = "mongodb://127.0.0.1:27017";
const DEFAULT_DB = "ucp_facultades";

async function connectDB(uri = process.env.MONGODB_URI, dbName = process.env.MONGODB_DB) {
  mongoose.set("strictQuery", true);

  await mongoose.connect(uri || DEFAULT_URI, {
    dbName: dbName || DEFAULT_DB,
    serverSelectionTimeoutMS: 10000,
  });

  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
