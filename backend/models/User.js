
const mongoose = require("mongoose");

// Define the User Schema
const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true,
            minlength: 6
        },

        role: {
            type: String,
            enum: ["customer", "pharmacist", "admin"],
            default: "customer"
        }
    },
    {
        timestamps: true
    }
);

// Create and export User Model
const User = mongoose.model("User", userSchema);

module.exports = User;
