const User = require("../models/User");

const PUBLIC_USER_FIELDS = ["_id", "__v", "id", "username", "email", "createdAt", "updatedAt"];

function publicUser(document) {
    const data = typeof document.toObject === "function" ? document.toObject() : document;
    return Object.fromEntries(
        PUBLIC_USER_FIELDS.filter((key) => Object.hasOwn(data, key)).map((key) => [key, data[key]])
    );
}

function sendUserError(res, error) {
    if (error?.code === 11000) {
        return res.status(409).json({ error: "A user with those details already exists" });
    }
    if (error?.name === "ValidationError" || error?.name === "CastError") {
        return res.status(400).json({ error: "Invalid user data" });
    }
    return res.status(500).json({ error: "Unable to process the user request" });
}

const getUserById = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findOne({"id": id});

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        res.status(200).json(publicUser(user));
    } catch (err) {
        sendUserError(res, err);
    }
};

const createUser = async (req, res) => {
    const { body } = req;
    if (!isNonEmptyObject(body)) {
        return res.status(400).json({ error: "A user body with at least one field is required" });
    }

    try {
        const user = await User.create(body);
        res.status(201).json(publicUser(user));
    } catch (err) {
        sendUserError(res, err);
    }
};

function isNonEmptyObject(body) {
    return body !== null && typeof body === "object" && !Array.isArray(body) && Object.keys(body).length > 0;
}

const updateUser = async (req, res) => {
    const { body } = req;
    if (!isNonEmptyObject(body)) {
        return res.status(400).json({ error: "An update body with at least one field is required" });
    }

    try {
        const { id } = req.params;
        const user = await User.findOneAndUpdate(
            { id },
            body,
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        res.status(200).json(publicUser(user));
    } catch (err) {
        sendUserError(res, err);
    }
};

const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.deleteOne({ "id": id});
        res.status(200).json(user);
    } catch (err) {
        sendUserError(res, err);
    }
};

module.exports = { getUserById, createUser, updateUser, deleteUser };
