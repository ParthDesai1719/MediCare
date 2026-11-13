
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Medicine = require("../models/Medicine");
const Order = require("../models/Order");

const {
    restoreMedicineStock
} = require("./stockHelper");

// Get all registered users
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select("-password");

        res.status(200).json({
            success: true,
            users
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Get all orders
const getAllOrders = async (req, res) => {
    try {
        const orders = await Order.find()
            .populate("customer", "name email")
            .populate("items.medicine", "name price")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            orders
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Get dashboard statistics
const getDashboardStats = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalMedicines = await Medicine.countDocuments();
        const totalOrders = await Order.countDocuments();

        const pendingPrescriptions = await Order.countDocuments({
            "prescription.status": "pending"
        });

        res.status(200).json({
            success: true,
            stats: {
                totalUsers,
                totalMedicines,
                totalOrders,
                pendingPrescriptions
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Get medicine batches expiring within 30 days
const getExpiringBatches = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const next30Days = new Date(today);
        next30Days.setDate(next30Days.getDate() + 30);
        next30Days.setHours(23, 59, 59, 999);

        const batches = await Medicine.aggregate([
            {
                $unwind: "$batches"
            },
            {
                $match: {
                    "batches.expiryDate": {
                        $gte: today,
                        $lte: next30Days
                    },
                    "batches.quantity": {
                        $gt: 0
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    medicineName: "$name",
                    batchNumber: "$batches.batchNumber",
                    quantity: "$batches.quantity",
                    expiryDate: "$batches.expiryDate"
                }
            },
            {
                $sort: {
                    expiryDate: 1
                }
            }
        ]);

        res.status(200).json({
            success: true,
            count: batches.length,
            batches
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Add a new batch to a medicine
const addMedicineBatch = async (req, res) => {
    try {
        const { batchNumber, quantity, expiryDate } = req.body;

        if (!batchNumber || !expiryDate) {
            return res.status(400).json({
                message: "Batch number and expiry date are required"
            });
        }

        if (!Number.isInteger(quantity) || quantity <= 0) {
            return res.status(400).json({
                message: "Quantity must be a positive integer"
            });
        }

        const expiry = new Date(expiryDate);

        if (isNaN(expiry.getTime())) {
            return res.status(400).json({
                message: "Invalid expiry date"
            });
        }

        const medicine = await Medicine.findById(req.params.id);

        if (!medicine) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        const existingBatch = medicine.batches.find(
            batch => batch.batchNumber === batchNumber.trim()
        );

        if (existingBatch) {
            return res.status(400).json({
                message: "Batch number already exists"
            });
        }

        medicine.batches.push({
            batchNumber: batchNumber.trim(),
            quantity,
            expiryDate: expiry
        });

        await medicine.save();

        res.status(201).json({
            message: "Medicine batch added successfully",
            medicine
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Update an existing medicine batch
const updateMedicineBatch = async (req, res) => {
    try {
        const { quantity, expiryDate } = req.body;

        const medicine = await Medicine.findById(req.params.id);

        if (!medicine) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        const batch = medicine.batches.id(req.params.batchId);

        if (!batch) {
            return res.status(404).json({
                message: "Batch not found"
            });
        }

        // Prevent changing a batch referenced by an active reservation
        const activeReservationExists = await Order.exists({
            stockDeducted: true,
            orderStatus: {
                $in: [
                    "pending_payment",
                    "processing"
                ]
            },
            "items.batchAllocations.batchId": batch._id
        });

        if (activeReservationExists) {
            return res.status(409).json({
                message: "This batch is reserved by an active order and cannot be modified right now"
            });
        }

        if (quantity !== undefined) {
            if (!Number.isInteger(quantity) || quantity < 0) {
                return res.status(400).json({
                    message: "Quantity must be a non-negative integer"
                });
            }

            batch.quantity = quantity;
        }

        if (expiryDate !== undefined) {
            const expiry = new Date(expiryDate);

            if (isNaN(expiry.getTime())) {
                return res.status(400).json({
                    message: "Invalid expiry date"
                });
            }

            batch.expiryDate = expiry;
        }

        await medicine.save();

        res.status(200).json({
            message: "Batch updated successfully",
            medicine
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Delete a medicine batch
const deleteMedicineBatch = async (req, res) => {
    try {
        const medicine = await Medicine.findById(req.params.id);

        if (!medicine) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        const batch = medicine.batches.id(req.params.batchId);

        if (!batch) {
            return res.status(404).json({
                message: "Batch not found"
            });
        }

        // Prevent deletion if an active order references this batch
        const activeReservationExists = await Order.exists({
            stockDeducted: true,
            orderStatus: {
                $in: [
                    "pending_payment",
                    "processing"
                ]
            },
            "items.batchAllocations.batchId": batch._id
        });

        if (activeReservationExists) {
            return res.status(409).json({
                message: "This batch is reserved by an active order and cannot be deleted"
            });
        }

        batch.deleteOne();

        await medicine.save();

        res.status(200).json({
            message: "Batch deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Create a pharmacist account
const createPharmacist = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please fill all fields"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });
        }

        const existingUser = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingUser) {
            return res.status(400).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const pharmacist = new User({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password: hashedPassword,
            role: "pharmacist"
        });

        await pharmacist.save();

        res.status(201).json({
            message: "Pharmacist account created successfully",
            pharmacist: {
                id: pharmacist._id,
                name: pharmacist.name,
                email: pharmacist.email,
                role: pharmacist.role
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Update order status
const updateOrderStatus = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { orderStatus } = req.body;

        const allowedStatuses = [
            "shipped",
            "delivered",
            "cancelled"
        ];

        if (!allowedStatuses.includes(orderStatus)) {
            return res.status(400).json({
                message: "Invalid order status"
            });
        }

        let updatedOrder = null;

        await session.withTransaction(async () => {

            const order = await Order.findById(req.params.id)
                .session(session);

            if (!order) {
                throw new Error("ORDER_NOT_FOUND");
            }

            // Payment must be completed before shipping or delivery
            if (
                (orderStatus === "shipped" ||
                    orderStatus === "delivered") &&
                order.paymentStatus !== "paid"
            ) {
                throw new Error("PAYMENT_NOT_COMPLETED");
            }

            // Validate shipping transition
            if (
                orderStatus === "shipped" &&
                order.orderStatus !== "processing"
            ) {
                throw new Error("INVALID_SHIPPING_STATUS");
            }

            // Validate delivery transition
            if (
                orderStatus === "delivered" &&
                order.orderStatus !== "shipped"
            ) {
                throw new Error("INVALID_DELIVERY_STATUS");
            }

            // Cancel an eligible order
            if (orderStatus === "cancelled") {

                if (
                    ![
                        "pending_verification",
                        "pending_payment",
                        "processing"
                    ].includes(order.orderStatus)
                ) {
                    throw new Error("ORDER_CANNOT_BE_CANCELLED");
                }

                // Do not cancel paid orders until refund handling exists
                if (order.paymentStatus === "paid") {
                    throw new Error("PAID_ORDER_REFUND_REQUIRED");
                }

                // Restore stock to the original batches exactly once
                if (order.stockDeducted) {

                    for (const item of order.items) {

                        if (
                            !item.batchAllocations ||
                            item.batchAllocations.length === 0
                        ) {
                            throw new Error("BATCH_ALLOCATIONS_MISSING");
                        }

                        await restoreMedicineStock(
                            item.medicine,
                            item.batchAllocations,
                            session
                        );
                    }

                    order.stockDeducted = false;
                }

                // Clear reservation timestamps
                order.stockReservedAt = null;
                order.stockReservationExpiresAt = null;
            }

            order.orderStatus = orderStatus;

            await order.save({ session });

            updatedOrder = order;
        });

        res.status(200).json({
            success: true,
            message: orderStatus === "cancelled"
                ? "Order cancelled and reserved stock released successfully"
                : "Order status updated successfully",
            order: updatedOrder
        });

    } catch (error) {
        console.error("Update Order Status Error:", error.message);

        if (error.message === "ORDER_NOT_FOUND") {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        if (error.message === "PAID_ORDER_REFUND_REQUIRED") {
            return res.status(400).json({
                message: "This order has already been paid. Process the customer refund before cancelling it."
            });
        }

        if (
            error.message === "INVALID_SHIPPING_STATUS" ||
            error.message === "INVALID_DELIVERY_STATUS" ||
            error.message === "ORDER_CANNOT_BE_CANCELLED" ||
            error.message === "PAYMENT_NOT_COMPLETED"
        ) {
            return res.status(400).json({
                message: error.message === "PAYMENT_NOT_COMPLETED"
                    ? "Payment must be completed before shipping or delivery"
                    : "Invalid order status transition"
            });
        }

        if (error.message === "BATCH_ALLOCATIONS_MISSING") {
            return res.status(400).json({
                message: "Cannot restore stock because batch allocations are missing"
            });
        }

        res.status(500).json({
            message: error.message
        });

    } finally {
        await session.endSession();
    }
};

// Export controller functions
module.exports = {
    getAllUsers,
    getAllOrders,
    getDashboardStats,
    getExpiringBatches,
    addMedicineBatch,
    updateMedicineBatch,
    deleteMedicineBatch,
    createPharmacist,
    updateOrderStatus
};
