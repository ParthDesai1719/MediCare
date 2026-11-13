
 // Import required packages
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");

// Load environment variables before importing routes
dotenv.config();

// Import routes
const authRoutes = require("./routes/authRoutes");
const medicineRoutes = require("./routes/medicineRoutes");
const orderRoutes = require("./routes/orderRoutes");
const pharmacistRoutes = require("./routes/pharmacistRoutes");
const adminRoutes = require("./routes/adminRoutes");
const paymentRoutes = require("./routes/paymentRoutes");

// Import database connection
const connectDB = require("./config/db");

// Import stock reservation worker
const {
    startStockReservationWorker
} = require("./services/stockReservationWorker");

// Initialize Express application
const app = express();

// Middleware
app.use(cors());

// Increased request size limit for Base64 medicine images
app.use(express.json({ limit: "5mb" }));

app.use(express.urlencoded({
    extended: true,
    limit: "5mb"
}));

// Authentication routes
app.use("/api/auth", authRoutes);

// Medicine routes
app.use("/api/medicines", medicineRoutes);

// Order routes
app.use("/api/orders", orderRoutes);

// Payment routes
app.use("/api/payments", paymentRoutes);

// Pharmacist routes
app.use("/api/pharmacist", pharmacistRoutes);

// Admin routes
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

        // Start automatic stock reservation expiry worker
        await startStockReservationWorker();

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
