
const express = require("express");

const router = express.Router();

const {
    getPendingPrescriptions,
    reviewPrescription,
    viewPrescription,
    getDashboardStats,
    getAllOrders,
    updateOrderStatus
} = require("../controllers/pharmacistController");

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

// Get pending prescriptions
router.get(
    "/pending-prescriptions",
    protect,
    pharmacistOnly,
    getPendingPrescriptions
);

// Approve or reject prescriptions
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

module.exports = router;
