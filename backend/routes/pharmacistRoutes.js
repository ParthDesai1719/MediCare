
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

router.get(
    "/dashboard-stats",
    protect,
    pharmacistOnly,
    getDashboardStats
);

router.get(
    "/pending-prescriptions",
    protect,
    pharmacistOnly,
    getPendingPrescriptions
);

router.put(
    "/review-prescription/:id",
    protect,
    pharmacistOnly,
    reviewPrescription
);

router.get(
    "/view-prescription/:id",
    protect,
    viewPrescription
);

router.get(
    "/orders",
    protect,
    pharmacistOnly,
    getAllOrders
);

router.put(
    "/orders/:id/status",
    protect,
    pharmacistOnly,
    updateOrderStatus
);

module.exports = router;
