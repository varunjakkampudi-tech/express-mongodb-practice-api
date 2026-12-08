const mongoose = require("mongoose");

async function connectDB() {
    const { MONGODB_URI, DB_NAME } = process.env;
    if (!MONGODB_URI || !DB_NAME) {
        throw new Error("Set MONGODB_URI and DB_NAME before starting the lab.");
    }
    return mongoose.connect(MONGODB_URI, {
        dbName: DB_NAME,
        serverSelectionTimeoutMS: 5000,
    });
}

module.exports = connectDB;
