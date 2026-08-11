require("dotenv").config();

const express = require("express");
const connectDB = require("./db.connect");
const dbRoute = require("./routes/dbRoute");

const app = express();
connectDB();

app.set("view engine", "ejs");
app.use(express.json());
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));
app.use("/db", dbRoute);

app.get("/", (req, res) => {
    res.send("server is running");
});

app.listen(8002, () => {
    console.log("server is running on port 8002");
});


// helment, cors and express-rate-limit
// multipart, multer
// morgan - For HTTP request logging, Winston - For application and error logging.
// pino-http (auto and munal req.log.info )
// and redact  // never log secrets
// create stream using fs and pipe to res
