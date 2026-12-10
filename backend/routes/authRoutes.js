
const express = require("express");

const router = express.Router();

const {
    registerUser,
    loginUser,
    getSavedAddress,
    saveAddress
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

router.post("/register", registerUser);

router.post("/login", loginUser);

router.get("/address", protect, getSavedAddress);

router.put("/address", protect, saveAddress);

module.exports = router;
