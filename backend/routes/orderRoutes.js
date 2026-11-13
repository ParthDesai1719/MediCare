
const express = require("express");

const router = express.Router();

// Import order controller
const {
    createOrder,
    getMyOrders,
    getMyOrderById
} = require("../controllers/orderController");

// Import middleware
const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
const validatePrescriptionFile = require("../middleware/fileValidationMiddleware");

// Create a new order with prescription validation
router.post(
    "/",
    protect,
    upload.single("prescription"),
    validatePrescriptionFile,
    createOrder
);

// Get all orders of logged-in customer
router.get("/my-orders", protect, getMyOrders);

// Get details of one customer order
router.get("/my-orders/:id", protect, getMyOrderById);

// Export router
module.exports = router;

