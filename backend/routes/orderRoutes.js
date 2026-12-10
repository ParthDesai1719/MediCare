
const express = require("express");

const router = express.Router();

const {
    createOrder,
    getMyOrders,
    getMyOrderById
} = require("../controllers/orderController");

const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
const validatePrescriptionFile = require("../middleware/fileValidationMiddleware");

router.post(
    "/",
    protect,
    upload.single("prescription"),
    validatePrescriptionFile,
    createOrder
);

router.get("/my-orders", protect, getMyOrders);

router.get("/my-orders/:id", protect, getMyOrderById);

module.exports = router;

