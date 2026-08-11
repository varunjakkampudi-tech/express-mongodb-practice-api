const express = require("express");
const dbRoute = express.Router();
const validateUser = require("../middleware/auth");
const { getUserById, createUser, updateUser, deleteUser } = require("../controllers/userController");

dbRoute.get("/:id", validateUser, getUserById);
dbRoute.post("/", validateUser, createUser);
dbRoute.put("/:id", validateUser, updateUser);
dbRoute.delete("/:id", validateUser, deleteUser);

module.exports = dbRoute;
