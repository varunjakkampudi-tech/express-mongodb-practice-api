const { once } = require("node:events");
const express = require("express");
const connectDB = require("./db.connect");
const bodyError = require("./middleware/bodyError");
const dbRoute = require("./routes/dbRoute");

const HOST = "127.0.0.1";
const PORT = 8002;

function createApp() {
    const app = express();
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(bodyError);
    app.use(express.static("public"));
    app.use("/db", dbRoute);
    app.use("/db", (_req, res) => {
        res.status(404).json({ error: "Database API route not found" });
    });

    app.get("/", (req, res) => {
        res.send("server is running");
    });

    return app;
}

async function startServer({ connect = connectDB, port = PORT, signal } = {}) {
    await connect();
    if (signal?.aborted) return null;
    const listener = createApp().listen(port, HOST);
    await once(listener, "listening");
    return listener;
}

if (require.main === module) {
    require("dotenv").config({ quiet: true });
    const mongoose = require("mongoose");
    const shutdown = new AbortController();

    function stop() {
        if (shutdown.signal.aborted) return;
        shutdown.abort();

        const deadline = setTimeout(() => {
            console.error("The lab did not shut down within 5 seconds.");
            process.exit(1);
        }, 5000);

        // Stop accepting requests and let active requests finish before closing MongoDB.
        startup.catch(() => null).then(async (listener) => {
            try {
                if (listener) {
                    await new Promise((resolve, reject) => {
                        listener.close((error) => error ? reject(error) : resolve());
                    });
                }
            } finally {
                await mongoose.disconnect();
            }
        }).then(() => {
            clearTimeout(deadline);
        }, () => {
            // Avoid exposing driver details or the URI on shutdown as well as startup.
            console.error("Could not shut down the lab cleanly.");
            process.exitCode = 1;
            // Keep the deadline if failed cleanup left handles behind, without keeping the process alive.
            deadline.unref();
        });
    }

    process.on("SIGINT", stop);
    process.on("SIGTERM", stop);

    const startup = startServer({ signal: shutdown.signal });
    startup.then(() => {
        if (!shutdown.signal.aborted) console.log(`MongoDB connected; open http://${HOST}:${PORT}/`);
    }).catch(() => {
        if (shutdown.signal.aborted) return;
        // The original exception and the URI may contain configuration details.
        console.error("Could not start the lab. Check the MongoDB settings and loopback port 8002.");
        process.exitCode = 1;
        stop();
    });
}

module.exports = { createApp, startServer };
