const { once } = require("node:events");
const express = require("express");
const connectDB = require("./db.connect");
const dbRoute = require("./routes/dbRoute");

const HOST = "127.0.0.1";
const PORT = 8002;

function createApp() {
    const app = express();
    app.set("view engine", "ejs");
    app.use(express.json());
    app.use(express.static("public"));
    app.use(express.urlencoded({ extended: true }));
    app.use("/db", dbRoute);

    app.get("/", (req, res) => {
        res.send("server is running");
    });

    return app;
}

async function startServer({ connect = connectDB, port = PORT } = {}) {
    await connect();
    const listener = createApp().listen(port, HOST);
    await once(listener, "listening");
    return listener;
}

if (require.main === module) {
    require("dotenv").config({ quiet: true });
    startServer().then(() => {
        console.log(`MongoDB connected; open http://${HOST}:${PORT}/`);
    }).catch(async () => {
        // The original exception and the URI may contain configuration details.
        console.error("Could not start the lab. Check the MongoDB settings and loopback port 8002.");
        await require("mongoose").disconnect().catch(() => {});
        process.exitCode = 1;
    });
}

module.exports = { createApp, startServer };
