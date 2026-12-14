const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        id: {
            type: Number,
            required: true,
            unique: true
        },
        username: {
            type: String,
            required: true,
            unique: true,
            minlength: 3,
            match: /\S/
        },
        email: {
            type: String,
            lowercase: true
        },
        password: {
            type: String,
            required: true,
            minlength: 8,
            maxlength: 16
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("dummyTest", userSchema);
