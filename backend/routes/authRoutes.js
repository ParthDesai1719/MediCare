
const express = require("express");

const router = express.Router();

// Import authentication controllers
const {
    registerUser,
    loginUser,
    getSavedAddress,
    saveAddress
} = require("../controllers/authController");

// Import authentication middleware
const { protect } = require("../middleware/authMiddleware");

// Register new customer
router.post("/register", registerUser);

// Login existing customer
router.post("/login", loginUser);

// Get customer's saved delivery address
router.get("/address", protect, getSavedAddress);

// Save or update customer's delivery address
router.put("/address", protect, saveAddress);

// Export router
module.exports = router;
