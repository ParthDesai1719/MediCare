
const express = require("express");

const router = express.Router();

// Import pharmacist controller functions
const {
    getPendingPrescriptions,
    reviewPrescription,
    viewPrescription,
    getDashboardStats,
    getAllOrders,
    updateOrderStatus
} = require("../controllers/pharmacistController");

// Import authentication middleware
const {
    protect,
    pharmacistOnly
} = require("../middleware/authMiddleware");

// Dashboard statistics
router.get(
    "/dashboard-stats",
    protect,
    pharmacistOnly,
    getDashboardStats
);

// Pending prescriptions
router.get(
    "/pending-prescriptions",
    protect,
    pharmacistOnly,
    getPendingPrescriptions
);

// Approve or reject prescription
router.put(
    "/review-prescription/:id",
    protect,
    pharmacistOnly,
    reviewPrescription
);

// View prescription securely
router.get(
    "/view-prescription/:id",
    protect,
    viewPrescription
);

// Get all orders
router.get(
    "/orders",
    protect,
    pharmacistOnly,
    getAllOrders
);

// Update order status
router.put(
    "/orders/:id/status",
    protect,
    pharmacistOnly,
    updateOrderStatus
);

module.exports = router;
