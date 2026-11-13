
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const Order = require("../models/Order");

const {
    deductMedicineStock
} = require("./stockHelper");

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

            // Find an order that is still pending
            const order = await Order.findOne({
                _id: req.params.id,
                "prescription.status": "pending"
            }).session(session);

            if (!order) {
                throw new Error("ORDER_NOT_PENDING");
            }

            // Deduct stock and record batch allocations on approval
            if (status === "approved") {

                if (order.stockDeducted) {
                    throw new Error("STOCK_ALREADY_DEDUCTED");
                }

                for (const item of order.items) {
                    const allocations = await deductMedicineStock(
                        item.medicine,
                        item.quantity,
                        session
                    );

                    item.batchAllocations = allocations;
                }

                order.stockDeducted = true;
                order.orderStatus = "processing";
            }

            // Cancel rejected orders
            if (status === "rejected") {
                order.orderStatus = "cancelled";
                order.prescription.rejectionReason =
                    rejectionReason.trim();
            }

            // Update prescription review details
            order.prescription.status = status;
            order.prescription.reviewedBy = req.user._id;
            order.prescription.reviewedAt = new Date();

            await order.save({ session });

            reviewedOrder = order;
        });

        res.status(200).json({
            message: "Prescription " + status + " successfully",
            order: reviewedOrder
        });

    } catch (error) {
        console.error("Prescription Review Error:", error.message);

        if (error.message === "ORDER_NOT_PENDING") {
            return res.status(404).json({
                message: "Order not found or prescription already reviewed"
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

        // Customers can only view their own prescriptions
        if (
            req.user.role === "customer" &&
            order.customer.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "You are not allowed to view this prescription"
            });
        }

        // Pharmacists can only view pending prescriptions
        if (
            req.user.role === "pharmacist" &&
            order.prescription.status !== "pending"
        ) {
            return res.status(403).json({
                message: "This prescription is no longer pending review"
            });
        }

        if (!order.prescription || !order.prescription.file) {
            return res.status(404).json({
                message: "Prescription file not found"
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

// Export controller functions
module.exports = {
    getPendingPrescriptions,
    reviewPrescription,
    viewPrescription
};
