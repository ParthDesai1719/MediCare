
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");
const User = require("./models/User");
const path = require("path");

// Load environment variables from .env
dotenv.config({
    path: path.join(__dirname, ".env")
});

const createAdmin = async () => {
    try {
        // Connect to MongoDB using the correct variable
        await mongoose.connect(process.env.MONGO_URI);

        console.log("Connected to MongoDB");

        // Check whether an admin already exists
        const existingAdmin = await User.findOne({
            role: "admin"
        });

        if (existingAdmin) {
            console.log("An admin account already exists.");
            return;
        }

        // Get admin password from environment variables
        const password = process.env.ADMIN_PASSWORD;

        if (!password || password.length < 8) {
            throw new Error(
                "Please set ADMIN_PASSWORD with at least 8 characters in .env"
            );
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create admin account
        const admin = new User({
            name: "MediCare Admin",
            email: "admin@medicare.com",
            password: hashedPassword,
            role: "admin"
        });

        await admin.save();

        console.log("Admin account created successfully!");
        console.log("Admin Email: admin@medicare.com");

    } catch (error) {
        console.error("Admin creation error:", error.message);

    } finally {
        await mongoose.disconnect();
        console.log("MongoDB connection closed");
    }
};

// Run admin creation
createAdmin();
