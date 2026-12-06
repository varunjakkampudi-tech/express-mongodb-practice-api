const User = require("../models/User");

const getUserById = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findOne({"id": id});

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        res.status(200).json(user);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const createUser = async (req, res) => {
    try {
        const user = await User.create(req.body);
        res.status(201).json(user);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findOneAndUpdate(
            { id },
            req.body,
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        res.status(200).json(user);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.deleteOne({ "id": id});
        res.status(200).json(user);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

module.exports = { getUserById, createUser, updateUser, deleteUser };
