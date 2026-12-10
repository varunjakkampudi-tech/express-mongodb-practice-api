const http = require("node:http");
const express = require("express");
const mongoose = require("mongoose");

const scenario = process.env.LAB_SHUTDOWN_TEST_SCENARIO;
const signal = process.env.LAB_SHUTDOWN_TEST_SIGNAL;
const original = express.application.listen;

function interrupt() {
    process.emit(signal);
    process.emit(signal);
    if (process.listenerCount(signal) === 0) {
        console.log("TEST_BASELINE_NO_CLEANUP");
        process.exit(88);
    }
}

express.application.listen = function (_port, host) {
    console.log("TEST_HTTP_LISTEN_CALLED");
    let finishRequest;
    if (scenario === "active-request") {
        this.get("/__shutdown_probe", (_request, response) => {
            response.on("finish", () => console.log("TEST_HTTP_RESPONSE_FINISHED"));
            finishRequest = () => response.end("end");
            response.write("start-");
        });
    }

    const server = original.call(this, 0, host);
    const close = server.close;
    server.close = function (callback) {
        if (scenario === "stuck-http") return this;
        const result = close.call(this, (error) => {
            console.log("TEST_HTTP_CLOSED");
            callback(error);
        });
        if (finishRequest) setImmediate(finishRequest);
        return result;
    };

    server.on("listening", () => {
        if (scenario !== "active-request") {
            setImmediate(interrupt);
            return;
        }
        http.get({ host, port: server.address().port, path: "/__shutdown_probe", agent: false }, (response) => {
            let body = "";
            response.setEncoding("utf8");
            response.once("data", () => {
                console.log("TEST_HTTP_RECEIVED_FIRST_CHUNK");
                interrupt();
            });
            response.on("data", (chunk) => { body += chunk; });
            response.on("end", () => console.log("TEST_HTTP_BODY=" + body));
        });
    });
    return server;
};

mongoose.connect = async () => {
    if (scenario === "startup-interrupt") {
        await new Promise((resolve) => setImmediate(() => {
            console.log("TEST_CONNECT_PENDING");
            interrupt();
            resolve();
        }));
        console.log("TEST_CONNECT_RESOLVED");
    }
    return mongoose;
};
mongoose.disconnect = async () => {
    if (scenario === "db-failure") throw new Error("TEST_DRIVER_SECRET");
    console.log("TEST_DB_DISCONNECTED");
};
