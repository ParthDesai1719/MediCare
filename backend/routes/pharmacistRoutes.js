
const express = require("express");

const router = express.Router();

// Import pharmacist controller functions
const {
    getPendingPrescriptions,
    reviewPrescription,
    viewPrescription
} = require("../controllers/pharmacistController");

// Import authentication middleware
const {
    protect,
    pharmacistOnly
} = require("../middleware/authMiddleware");

// Get all pending prescriptions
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

// Export router
module.exports = router;
