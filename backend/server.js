// Import required packages
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const medicineRoutes = require("./routes/medicineRoutes");
const orderRoutes = require("./routes/orderRoutes");
const pharmacistRoutes = require("./routes/pharmacistRoutes");
const adminRoutes = require("./routes/adminRoutes");

// Load environment variables
dotenv.config();

// Import database connection
const connectDB = require("./config/db");

// Initialize Express application
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
// Authentication routes
app.use("/api/auth", authRoutes);
// Medicine routes
app.use("/api/medicines", medicineRoutes);
// Order routes
app.use("/api/orders", orderRoutes);
// Pharmacist routes
app.use("/api/pharmacist", pharmacistRoutes);
app.use("/api/admin", adminRoutes);

// Basic test route
app.get("/", (req, res) => {
    res.send("MediCare API is running!");
});

// Start server
const startServer = async () => {
    try {
        // Connect to MongoDB
        await connectDB();

        // Start Express server
        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`MediCare Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
