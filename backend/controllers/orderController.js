
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Medicine = require("../models/Medicine");
const fs = require("fs");
const path = require("path");

const {
    deductMedicineStock
} = require("./stockHelper");

// Create a new order
const createOrder = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        let responseOrder = null;

        await session.withTransaction(async () => {
            const { items } = req.body;

            if (!Array.isArray(items) || items.length === 0) {
                throw new Error("Please add medicines to your order");
            }

            // Combine duplicate medicine entries
            const combinedItems = {};

            for (const item of items) {
                if (!mongoose.Types.ObjectId.isValid(item.medicine)) {
                    throw new Error("Invalid medicine ID");
                }

                if (!Number.isInteger(item.quantity) || item.quantity < 1) {
                    throw new Error("Invalid medicine quantity");
                }

                const id = item.medicine.toString();

                combinedItems[id] =
                    (combinedItems[id] || 0) + item.quantity;
            }

            let totalAmount = 0;
            let requiresPrescription = false;
            const orderItems = [];

            // Check medicine details and stock
            for (const medicineId of Object.keys(combinedItems)) {
                const medicine = await Medicine.findById(medicineId)
                    .session(session);

                if (!medicine) {
                    throw new Error("Medicine not found");
                }

                const quantity = combinedItems[medicineId];

                const today = new Date();
                today.setHours(0, 0, 0, 0);

                let availableStock = 0;

                for (const batch of medicine.batches) {
                    const expiryDate = new Date(batch.expiryDate);

                    if (expiryDate >= today && batch.quantity > 0) {
                        availableStock += batch.quantity;
                    }
                }

                if (availableStock < quantity) {
                    throw new Error(
                        "Insufficient stock for " + medicine.name
                    );
                }

                if (medicine.rxRequired) {
                    requiresPrescription = true;
                }

                totalAmount += medicine.price * quantity;

                orderItems.push({
                    medicine: medicine._id,
                    quantity,
                    price: medicine.price,
                    batchAllocations: []
                });
            }

            // Check prescription upload
            if (requiresPrescription && !req.file) {
                throw new Error("Prescription is required for this order");
            }

            // Deduct stock and record batch allocations
            if (!requiresPrescription) {
                for (const item of orderItems) {
                    const allocations = await deductMedicineStock(
                        item.medicine,
                        item.quantity,
                        session
                    );

                    item.batchAllocations = allocations;
                }
            }

            // Create order
            const order = new Order({
                customer: req.user._id,
                items: orderItems,
                prescription: {
                    file: req.file ? req.file.filename : "",
                    status: requiresPrescription
                        ? "pending"
                        : "not_required"
                },
                totalAmount,
                orderStatus: requiresPrescription
                    ? "pending_verification"
                    : "processing",
                stockDeducted: !requiresPrescription
            });

            await order.save({ session });

            responseOrder = order;
        });

        res.status(201).json({
            message: "Order placed successfully",
            order: responseOrder
        });

    } catch (error) {
        console.error("Create Order Error:", error.message);

        // Delete uploaded prescription if order creation fails
        if (req.file) {
            const filePath = path.join(
                __dirname,
                "../uploads/prescriptions",
                req.file.filename
            );

            if (fs.existsSync(filePath)) {
                try {
                    await fs.promises.unlink(filePath);
                    console.log("Unused prescription file deleted");
                } catch (fileError) {
                    console.error(
                        "Prescription cleanup error:",
                        fileError.message
                    );
                }
            }
        }

        const message = error.message;

        const statusCode =
            message === "Medicine not found" ? 404 :
            message.includes("Insufficient stock") ||
            message.includes("Invalid") ||
            message.includes("required") ||
            message.includes("Please add") ? 400 : 500;

        res.status(statusCode).json({
            message
        });

    } finally {
        await session.endSession();
    }
};

// Get all orders of the logged-in customer
const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({
            customer: req.user._id
        })
            .populate("items.medicine", "name price image")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Get details of a particular customer order
const getMyOrderById = async (req, res) => {
    try {
        const order = await Order.findOne({
            _id: req.params.id,
            customer: req.user._id
        }).populate("items.medicine", "name price image");

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.status(200).json({
            success: true,
            order
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = {
    createOrder,
    getMyOrders,
    getMyOrderById
};
