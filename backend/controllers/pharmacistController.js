
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const Order = require("../models/Order");

const {
    deductMedicineStock
} = require("./stockHelper");

// Stock reservation duration: 30 minutes
const STOCK_RESERVATION_DURATION = 30 * 60 * 1000;

// Get orders waiting for prescription verification
const getPendingPrescriptions = async (req, res) => {
    try {
        const orders = await Order.find({
            "prescription.status": "pending"
        })
            .populate("customer", "name email")
            .populate("items.medicine", "name price");

        res.status(200).json({
            count: orders.length,
            orders
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: "Error fetching pending prescriptions"
        });
    }
};

// Approve or reject prescription
const reviewPrescription = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { status, rejectionReason } = req.body;

        if (status !== "approved" && status !== "rejected") {
            return res.status(400).json({
                message: "Invalid prescription status"
            });
        }

        if (
            status === "rejected" &&
            (!rejectionReason || !rejectionReason.trim())
        ) {
            return res.status(400).json({
                message: "Please provide a rejection reason"
            });
        }

        let reviewedOrder = null;

        await session.withTransaction(async () => {

            const order = await Order.findOne({
                _id: req.params.id,
                "prescription.status": "pending",
                orderStatus: "pending_verification",
                paymentStatus: { $ne: "paid" }
            }).session(session);

            if (!order) {
                throw new Error("ORDER_NOT_PENDING");
            }

            if (status === "approved") {

                if (order.stockDeducted) {
                    throw new Error("STOCK_ALREADY_DEDUCTED");
                }

                // Deduct stock using FEFO batch allocation
                for (const item of order.items) {
                    const allocations = await deductMedicineStock(
                        item.medicine,
                        item.quantity,
                        session
                    );

                    item.batchAllocations = allocations;
                }

                // Mark stock as deducted
                order.stockDeducted = true;

                // Start the 30-minute reservation after approval
                const reservationStart = new Date();

                const reservationExpiry = new Date(
                    reservationStart.getTime() +
                    STOCK_RESERVATION_DURATION
                );

                order.stockReservedAt = reservationStart;
                order.stockReservationExpiresAt = reservationExpiry;

                // Approved order waits for payment
                order.orderStatus = "pending_payment";
            }

            if (status === "rejected") {

                order.orderStatus = "cancelled";

                order.prescription.rejectionReason =
                    rejectionReason.trim();

                order.stockDeducted = false;
                order.stockReservedAt = null;
                order.stockReservationExpiresAt = null;
            }

            order.prescription.status = status;
            order.prescription.reviewedBy = req.user._id;
            order.prescription.reviewedAt = new Date();

            await order.save({ session });

            reviewedOrder = order;
        });

        res.status(200).json({
            success: true,
            message: status === "approved"
                ? "Prescription approved. Please complete payment within 30 minutes to reserve your stock."
                : "Prescription rejected successfully",
            order: reviewedOrder
        });

    } catch (error) {
        console.error("Prescription Review Error:", error.message);

        if (error.message === "ORDER_NOT_PENDING") {
            return res.status(404).json({
                message: "Order not found, already reviewed, or no longer awaiting verification"
            });
        }

        if (error.message === "STOCK_ALREADY_DEDUCTED") {
            return res.status(400).json({
                message: "Stock has already been deducted"
            });
        }

        if (error.message.includes("Insufficient stock")) {
            return res.status(400).json({
                message: error.message
            });
        }

        res.status(500).json({
            message: "Error reviewing prescription"
        });

    } finally {
        await session.endSession();
    }
};

// View a prescription file securely
const viewPrescription = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        if (!order.prescription || !order.prescription.file) {
            return res.status(404).json({
                message: "Prescription file not found"
            });
        }

        if (
            req.user.role === "customer" &&
            order.customer.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "You are not allowed to view this prescription"
            });
        }

        if (
            req.user.role === "pharmacist" &&
            order.prescription.status !== "pending"
        ) {
            return res.status(403).json({
                message: "This prescription is no longer pending review"
            });
        }

        const filePath = path.resolve(
            __dirname,
            "../uploads/prescriptions",
            path.basename(order.prescription.file)
        );

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                message: "Prescription file does not exist"
            });
        }

        res.sendFile(filePath);

    } catch (error) {
        console.error("View Prescription Error:", error.message);

        res.status(500).json({
            message: "Error viewing prescription"
        });
    }
};

// Get pharmacist dashboard statistics
const getDashboardStats = async (req, res) => {
    try {
        const [
            pendingPrescriptions,
            approvedPrescriptions,
            totalOrders,
            processingOrders,
            recentOrders
        ] = await Promise.all([
            Order.countDocuments({
                "prescription.status": "pending"
            }),

            Order.countDocuments({
                "prescription.status": "approved"
            }),

            Order.countDocuments(),

            Order.countDocuments({
                orderStatus: "processing",
                paymentStatus: "paid"
            }),

            Order.find()
                .populate("customer", "name email")
                .populate("items.medicine", "name price")
                .sort({ createdAt: -1 })
                .limit(5)
        ]);

        res.status(200).json({
            success: true,
            stats: {
                pendingPrescriptions,
                approvedPrescriptions,
                totalOrders,
                processingOrders
            },
            recentOrders
        });

    } catch (error) {
        console.error("Dashboard Stats Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch pharmacist dashboard statistics"
        });
    }
};

// Get all orders with customer and medicine information
const getAllOrders = async (req, res) => {
    try {
        const orders = await Order.find()
            .populate("customer", "name email")
            .populate("items.medicine", "name price")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        console.error("Get All Orders Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch orders"
        });
    }
};

// Update order status with enforced transitions
const updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const { id } = req.params;

        const allowedTransitions = {
            processing: "shipped",
            shipped: "delivered"
        };

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        if (!["shipped", "delivered"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status"
            });
        }

        const order = await Order.findById(id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (order.orderStatus === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cancelled orders cannot be updated"
            });
        }

        if (order.paymentStatus !== "paid") {
            return res.status(400).json({
                success: false,
                message: "Only paid orders can be shipped or delivered"
            });
        }

        const expectedNextStatus =
            allowedTransitions[order.orderStatus];

        if (expectedNextStatus !== status) {
            return res.status(400).json({
                success: false,
                message: `This order cannot move from ${order.orderStatus} to ${status}`
            });
        }

        // Conditional update prevents stale or simultaneous updates
        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: id,
                orderStatus: order.orderStatus,
                paymentStatus: "paid"
            },
            {
                $set: {
                    orderStatus: status
                }
            },
            {
                new: true,
                runValidators: true
            }
        )
            .populate("customer", "name email")
            .populate("items.medicine", "name price");

        if (!updatedOrder) {
            return res.status(409).json({
                success: false,
                message: "Order changed during this update. Refresh and try again."
            });
        }

        res.status(200).json({
            success: true,
            message: `Order successfully marked as ${status}`,
            order: updatedOrder
        });

    } catch (error) {
        console.error("Update Order Status Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update order status"
        });
    }
};

// Export controller functions
module.exports = {
    getPendingPrescriptions,
    reviewPrescription,
    viewPrescription,
    getDashboardStats,
    getAllOrders,
    updateOrderStatus
};
