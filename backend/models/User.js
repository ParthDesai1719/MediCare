
const mongoose = require("mongoose");

// Saved delivery address schema
const savedAddressSchema = new mongoose.Schema(
    {
        phone: {
            type: String,
            default: "",
            trim: true
        },

        addressLine: {
            type: String,
            default: "",
            trim: true
        },

        city: {
            type: String,
            default: "",
            trim: true
        },

        state: {
            type: String,
            default: "",
            trim: true
        },

        pincode: {
            type: String,
            default: "",
            trim: true
        }
    },
    {
        _id: false
    }
);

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
        },

        // Reusable saved delivery address
        savedAddress: {
            type: savedAddressSchema,
            default: () => ({})
        }
    },
    {
        timestamps: true
    }
);

// Create and export User Model
const User = mongoose.model("User", userSchema);

module.exports = User;
