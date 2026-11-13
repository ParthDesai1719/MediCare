
require("dotenv").config({
    path: require("path").resolve(__dirname, "../.env")
});

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const connectDB = require("../config/db");
const User = require("../models/User");

const createPharmacist = async () => {
    try {
        // Pharmacist credentials
        const name = "Pharmacist";
        const email = "pharmacist@medicare.com";
        const password = "pharmacist@123";

        console.log("Connecting to MongoDB...");

        // Connect to database
        await connectDB();

        // Check whether account already exists
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            if (existingUser.role === "pharmacist") {
                console.log("\nPharmacist account already exists!");
                console.log("Email:", existingUser.email);
                console.log("Role:", existingUser.role);
                return;
            }

            throw new Error(
                "This email is already registered to another user."
            );
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create pharmacist account
        const pharmacist = new User({
            name,
            email,
            password: hashedPassword,
            role: "pharmacist"
        });

        await pharmacist.save();

        console.log("\n================================");
        console.log("PHARMACIST CREATED SUCCESSFULLY");
        console.log("================================");
        console.log("Name:", pharmacist.name);
        console.log("Email:", pharmacist.email);
        console.log("Role:", pharmacist.role);
        console.log("================================");

        console.log("\nYou can now log in to MediCare.");

    } catch (error) {
        console.error("\nPharmacist Seed Error:", error.message);
        process.exitCode = 1;

    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
            console.log("\nMongoDB connection closed.");
        }
    }
};

createPharmacist();
