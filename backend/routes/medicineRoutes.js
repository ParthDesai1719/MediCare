
const express = require("express");

const router = express.Router();

const {
    addMedicine,
    getMedicines,
    searchMedicines,
    getMedicineById,
    updateMedicine
} = require("../controllers/medicineController");

const {
    protect,
    adminOnly
} = require("../middleware/authMiddleware");

router.get("/", getMedicines);

router.get("/search", searchMedicines);

router.get("/:id", getMedicineById);

router.post("/", protect, adminOnly, addMedicine);

router.put("/:id", protect, adminOnly, updateMedicine);

module.exports = router;
