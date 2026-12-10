
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Medicine = require("../models/Medicine");
const User = require("../models/User");
const fs = require("fs");
const path = require("path");

const {
    deductMedicineStock
} = require("./stockHelper");

const STOCK_RESERVATION_DURATION = 30 * 60 * 1000;

const createOrder = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        let responseOrder = null;

        await session.withTransaction(async () => {

            let items = req.body.items;

            if (typeof items === "string") {
                try {
                    items = JSON.parse(items);
                } catch {
                    throw new Error("Invalid order items format");
                }
            }

            if (!Array.isArray(items) || items.length === 0) {
                throw new Error("Please add medicines to your order");
            }

            const customer = await User.findById(req.user._id)
                .session(session);

            if (!customer) {
                throw new Error("Customer not found");
            }

            const savedAddress = customer.savedAddress;

            if (
                !savedAddress ||
                !savedAddress.phone ||
                !savedAddress.addressLine ||
                !savedAddress.city ||
                !savedAddress.state ||
                !savedAddress.pincode
            ) {
                throw new Error(
                    "Please save your delivery address before placing an order"
                );
            }

            const deliveryAddress = {
                phone: savedAddress.phone,
                addressLine: savedAddress.addressLine,
                city: savedAddress.city,
                state: savedAddress.state,
                pincode: savedAddress.pincode
            };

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

            if (requiresPrescription && !req.file) {
                throw new Error("Prescription is required for this order");
            }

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

            const reservationStart = !requiresPrescription
                ? new Date()
                : null;

            const reservationExpiry = reservationStart
                ? new Date(
                    reservationStart.getTime() +
                    STOCK_RESERVATION_DURATION
                )
                : null;

            const order = new Order({
                customer: req.user._id,
                items: orderItems,

                deliveryAddress,

                prescription: {
                    file: req.file ? req.file.filename : "",
                    status: requiresPrescription
                        ? "pending"
                        : "not_required"
                },

                totalAmount,

                orderStatus: requiresPrescription
                    ? "pending_verification"
                    : "pending_payment",

                paymentStatus: "pending",

                stockDeducted: !requiresPrescription,

                stockReservedAt: reservationStart,
                stockReservationExpiresAt: reservationExpiry
            });

            await order.save({ session });

            responseOrder = order;
        });

        res.status(201).json({
            success: true,
            message: responseOrder.prescription.status === "pending"
                ? "Order submitted for prescription verification"
                : "Order created. Please complete payment within 30 minutes to reserve your stock",
            order: responseOrder
        });

    } catch (error) {
        console.error("Create Order Error:", error.message);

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
            message === "Medicine not found" ||
            message === "Customer not found" ? 404 :
            message.includes("Insufficient stock") ||
            message.includes("Invalid") ||
            message.includes("required") ||
            message.includes("Please add") ? 400 : 500;

        res.status(statusCode).json({
            success: false,
            message
        });

    } finally {
        await session.endSession();
    }
};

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
