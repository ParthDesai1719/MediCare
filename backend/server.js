
const fs = require("fs");
const path = require("path");
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();

const authRoutes = require("./routes/authRoutes");
const medicineRoutes = require("./routes/medicineRoutes");
const orderRoutes = require("./routes/orderRoutes");
const pharmacistRoutes = require("./routes/pharmacistRoutes");
const adminRoutes = require("./routes/adminRoutes");
const paymentRoutes = require("./routes/paymentRoutes");

const connectDB = require("./config/db");

const {
    startStockReservationWorker
} = require("./services/stockReservationWorker");

const app = express();

app.use(cors());

app.use(express.json({ limit: "5mb" }));

app.use(express.urlencoded({
    extended: true,
    limit: "5mb"
}));

app.use("/api/auth", authRoutes);

app.use("/api/medicines", medicineRoutes);

app.use("/api/orders", orderRoutes);

app.use("/api/payments", paymentRoutes);

app.use("/api/pharmacist", pharmacistRoutes);

app.use("/api/admin", adminRoutes);

app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});

const frontendDistPath = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(frontendDistPath)) {
    app.use(express.static(frontendDistPath));
    app.get(/^(?!\/api).*/, (req, res) => {
        res.sendFile(path.join(frontendDistPath, "index.html"));
    });
} else {
    app.get("/", (req, res) => {
        res.send("MediCare API is running!");
    });
}

const startServer = async () => {
    try {
        await connectDB();

        await startStockReservationWorker();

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
