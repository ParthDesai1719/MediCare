
const express = require("express");

const router = express.Router();

// Import medicine controller functions
const {
    addMedicine,
    getMedicines,
    searchMedicines,
    getMedicineById,
    updateMedicine
} = require("../controllers/medicineController");

// Import authentication middleware
const {
    protect,
    adminOnly
} = require("../middleware/authMiddleware");

// Get all medicines
router.get("/", getMedicines);

// Search medicines
router.get("/search", searchMedicines);

// Get medicine by ID
router.get("/:id", getMedicineById);

// Add new medicine (Admin only)
router.post("/", protect, adminOnly, addMedicine);

// Update medicine (Admin only)
router.put("/:id", protect, adminOnly, updateMedicine);

// Export router
module.exports = router;
