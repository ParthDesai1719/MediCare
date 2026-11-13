
const express = require("express");

const router = express.Router();

// Import authentication controllers
const {
    registerUser,
    loginUser
} = require("../controllers/authController");

// Register new customer
router.post("/register", registerUser);

// Login existing customer
router.post("/login", loginUser);

// Export router
module.exports = router;
