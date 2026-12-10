
const Razorpay = require("razorpay");
const crypto = require("crypto");
const Order = require("../models/Order");

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

const createPaymentOrder = async (req, res) => {
    try {
        const { orderId } = req.body;

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: "Order ID is required"
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            customer: req.user._id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (order.orderStatus === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cancelled orders cannot be paid"
            });
        }

        if (["shipped", "delivered"].includes(order.orderStatus)) {
            return res.status(400).json({
                success: false,
                message: "This order can no longer be paid"
            });
        }

        if (order.paymentStatus === "paid") {
            return res.status(400).json({
                success: false,
                message: "This order has already been paid"
            });
        }

        if (order.prescription.status === "pending") {
            return res.status(400).json({
                success: false,
                message: "Your prescription must be approved before payment"
            });
        }

        if (order.prescription.status === "rejected") {
            return res.status(400).json({
                success: false,
                message: "Payment is not available for rejected prescriptions"
            });
        }

        if (!order.stockDeducted) {
            return res.status(400).json({
                success: false,
                message: "Stock is not reserved for this order"
            });
        }

        if (order.orderStatus !== "pending_payment") {
            return res.status(400).json({
                success: false,
                message: "This order is not awaiting payment"
            });
        }

        const now = new Date();

        if (
            !order.stockReservationExpiresAt ||
            order.stockReservationExpiresAt <= now
        ) {
            return res.status(400).json({
                success: false,
                message: "Your stock reservation has expired. Please place a new order."
            });
        }

        const amountInPaise = Math.round(order.totalAmount * 100);

        if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid order amount"
            });
        }

        const razorpayOrder = await razorpay.orders.create({
            amount: amountInPaise,
            currency: "INR",
            receipt: `medicare_${order._id}`
        });

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: order._id,
                customer: req.user._id,
                orderStatus: "pending_payment",
                paymentStatus: { $ne: "paid" },
                stockDeducted: true,
                stockReservationExpiresAt: {
                    $gt: new Date()
                },
                "prescription.status": {
                    $in: ["not_required", "approved"]
                }
            },
            {
                $set: {
                    razorpayOrderId: razorpayOrder.id,
                    paymentStatus: "pending",
                    paymentFailedReason: ""
                },
                $inc: {
                    paymentAttempts: 1
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedOrder) {
            return res.status(409).json({
                success: false,
                message: "Your stock reservation expired or the order changed. Please refresh your orders."
            });
        }

        res.status(201).json({
            success: true,
            message: "Payment order created successfully",
            razorpayOrderId: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            key: process.env.RAZORPAY_KEY_ID
        });

    } catch (error) {
        console.error("Create Payment Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to create payment order"
        });
    }
};

const verifyPayment = async (req, res) => {
    try {
        const {
            orderId,
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        } = req.body;

        if (
            !orderId ||
            !razorpay_order_id ||
            !razorpay_payment_id ||
            !razorpay_signature
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment details are incomplete"
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            customer: req.user._id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (order.paymentStatus === "paid") {
            if (order.razorpayPaymentId === razorpay_payment_id) {
                return res.status(200).json({
                    success: true,
                    message: "Payment has already been verified",
                    order
                });
            }

            return res.status(409).json({
                success: false,
                message: "A different payment has already been recorded for this order"
            });
        }

        if (order.orderStatus === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cancelled orders cannot be paid"
            });
        }

        if (order.prescription.status === "pending") {
            return res.status(400).json({
                success: false,
                message: "Prescription approval is still pending"
            });
        }

        if (order.prescription.status === "rejected") {
            return res.status(400).json({
                success: false,
                message: "Payment is unavailable for rejected prescriptions"
            });
        }

        if (
            order.orderStatus !== "pending_payment" ||
            !order.stockDeducted
        ) {
            return res.status(400).json({
                success: false,
                message: "This order is not eligible for payment"
            });
        }

        if (order.razorpayOrderId !== razorpay_order_id) {
            return res.status(400).json({
                success: false,
                message: "Payment order does not match this order"
            });
        }

        const generatedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex");

        const signatureBuffer = Buffer.from(razorpay_signature);
        const generatedBuffer = Buffer.from(generatedSignature);

        const isValid =
            signatureBuffer.length === generatedBuffer.length &&
            crypto.timingSafeEqual(signatureBuffer, generatedBuffer);

        if (!isValid) {
            return res.status(400).json({
                success: false,
                message: "Payment verification failed"
            });
        }

        const razorpayOrder = await razorpay.orders.fetch(
            razorpay_order_id
        );

        if (
            razorpayOrder.receipt !== `medicare_${order._id}` ||
            razorpayOrder.amount !== Math.round(order.totalAmount * 100) ||
            razorpayOrder.currency !== "INR"
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment order details do not match"
            });
        }

        const payment = await razorpay.payments.fetch(
            razorpay_payment_id
        );

        if (
            payment.order_id !== razorpay_order_id ||
            payment.status !== "captured" ||
            payment.amount !== razorpayOrder.amount ||
            payment.currency !== "INR"
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment has not been successfully captured"
            });
        }

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: order._id,
                customer: req.user._id,
                razorpayOrderId: razorpay_order_id,
                orderStatus: "pending_payment",
                paymentStatus: { $ne: "paid" },
                stockDeducted: true,
                stockReservationExpiresAt: {
                    $gt: new Date()
                },
                "prescription.status": {
                    $in: ["not_required", "approved"]
                }
            },
            {
                $set: {
                    paymentStatus: "paid",
                    razorpayPaymentId: razorpay_payment_id,
                    razorpaySignature: razorpay_signature,
                    paymentFailedReason: "",
                    paymentVerifiedAt: new Date(),
                    orderStatus: "processing",

                    stockReservedAt: null,
                    stockReservationExpiresAt: null
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedOrder) {

            const latestOrder = await Order.findOne({
                _id: order._id,
                customer: req.user._id
            });

            if (
                latestOrder &&
                latestOrder.paymentStatus === "paid" &&
                latestOrder.razorpayPaymentId === razorpay_payment_id
            ) {
                return res.status(200).json({
                    success: true,
                    message: "Payment has already been verified",
                    order: latestOrder
                });
            }

            console.error(
                "PAYMENT RECONCILIATION REQUIRED:",
                {
                    orderId: order._id.toString(),
                    razorpayOrderId: razorpay_order_id,
                    razorpayPaymentId: razorpay_payment_id,
                    orderStatus: latestOrder?.orderStatus,
                    paymentStatus: latestOrder?.paymentStatus
                }
            );

            return res.status(409).json({
                success: false,
                paymentCaptured: true,
                message: "Razorpay captured your payment, but your stock reservation has expired or the order has changed. Do not retry payment. Your payment requires refund reconciliation. Please contact support."
            });
        }

        res.status(200).json({
            success: true,
            message: "Payment verified successfully",
            order: updatedOrder
        });

    } catch (error) {
        console.error("Payment Verification Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to verify payment"
        });
    }
};

const markPaymentFailed = async (req, res) => {
    try {
        const { orderId, reason, razorpayOrderId } = req.body;

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: "Order ID is required"
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            customer: req.user._id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (order.paymentStatus === "paid") {
            return res.status(400).json({
                success: false,
                message: "This order has already been paid"
            });
        }

        if (order.orderStatus === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "This order has been cancelled"
            });
        }

        if (
            razorpayOrderId &&
            razorpayOrderId !== order.razorpayOrderId
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment attempt does not match this order"
            });
        }

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: order._id,
                customer: req.user._id,
                orderStatus: "pending_payment",
                paymentStatus: { $ne: "paid" },
                razorpayOrderId: order.razorpayOrderId,
                stockReservationExpiresAt: {
                    $gt: new Date()
                }
            },
            {
                $set: {
                    paymentStatus: "failed",
                    paymentFailedReason:
                        typeof reason === "string"
                            ? reason.slice(0, 500)
                            : "Payment was not completed"
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedOrder) {
            return res.status(409).json({
                success: false,
                message: "The order has expired or changed. Refresh your orders."
            });
        }

        res.status(200).json({
            success: true,
            message: "Failed payment recorded",
            order: updatedOrder
        });

    } catch (error) {
        console.error("Mark Payment Failed Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update payment status"
        });
    }
};

module.exports = {
    createPaymentOrder,
    verifyPayment,
    markPaymentFailed
};
