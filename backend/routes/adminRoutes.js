const express = require("express");

const {
    getAllUsers,
    getAllOrders,
    getDashboardStats,
    getExpiringBatches,
    addMedicineBatch,
    updateMedicineBatch,
    deleteMedicineBatch,
    createPharmacist,
    updateOrderStatus
} = require("../controllers/adminController");

const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, adminOnly);

router.get("/users", getAllUsers);

router.get("/orders", getAllOrders);

router.put("/orders/:id/status", updateOrderStatus);

router.get("/dashboard", getDashboardStats);

router.get("/expiring-batches", getExpiringBatches);

router.post("/medicines/:id/batches", addMedicineBatch);

router.put("/medicines/:id/batches/:batchId", updateMedicineBatch);

router.delete("/medicines/:id/batches/:batchId", deleteMedicineBatch);

router.post("/create-pharmacist", createPharmacist);

module.exports = router;