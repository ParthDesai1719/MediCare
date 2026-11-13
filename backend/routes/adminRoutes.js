const express = require("express");

const {
    getAllUsers,
    getAllOrders,
    getDashboardStats,
    getExpiringBatches,
    addMedicineBatch,
    updateMedicineBatch,
    deleteMedicineBatch,
    createPharmacist,
    updateOrderStatus
} = require("../controllers/adminController");

const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// All routes below require admin login
router.use(protect, adminOnly);

// Get all users
router.get("/users", getAllUsers);

// Get all orders
router.get("/orders", getAllOrders);

// Update order status
router.put("/orders/:id/status", updateOrderStatus);

// Get dashboard statistics
router.get("/dashboard", getDashboardStats);

// Get batches expiring within 30 days
router.get("/expiring-batches", getExpiringBatches);

// Add a medicine batch
router.post("/medicines/:id/batches", addMedicineBatch);

// Update a medicine batch
router.put("/medicines/:id/batches/:batchId", updateMedicineBatch);

// Delete a medicine batch
router.delete("/medicines/:id/batches/:batchId", deleteMedicineBatch);

// Create a pharmacist account
router.post("/create-pharmacist", createPharmacist);

module.exports = router;