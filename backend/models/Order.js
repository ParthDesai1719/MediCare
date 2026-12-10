
const mongoose = require("mongoose");

const batchAllocationSchema = new mongoose.Schema({
    batchId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },

    batchNumber: {
        type: String,
        required: true
    },

    quantity: {
        type: Number,
        required: true,
        min: 1
    }
});

const orderItemSchema = new mongoose.Schema({
    medicine: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Medicine",
        required: true
    },

    quantity: {
        type: Number,
        required: true,
        min: 1
    },

    price: {
        type: Number,
        required: true,
        min: 0
    },

    batchAllocations: {
        type: [batchAllocationSchema],
        default: []
    }
});

const prescriptionSchema = new mongoose.Schema(
    {
        file: {
            type: String,
            default: ""
        },

        status: {
            type: String,
            enum: ["not_required", "pending", "approved", "rejected"],
            default: "not_required"
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        rejectionReason: {
            type: String,
            default: ""
        },

        reviewedAt: {
            type: Date,
            default: null
        }
    },
    {
        _id: false
    }
);

const deliveryAddressSchema = new mongoose.Schema(
    {
        phone: {
            type: String,
            required: true
        },

        addressLine: {
            type: String,
            required: true
        },

        city: {
            type: String,
            required: true
        },

        state: {
            type: String,
            required: true
        },

        pincode: {
            type: String,
            required: true
        }
    },
    {
        _id: false
    }
);

const orderSchema = new mongoose.Schema(
    {
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        items: {
            type: [orderItemSchema],
            required: true
        },

        deliveryAddress: {
            type: deliveryAddressSchema,
            required: true
        },

        prescription: {
            type: prescriptionSchema,
            default: () => ({})
        },

        totalAmount: {
            type: Number,
            required: true,
            min: 0
        },

        orderStatus: {
            type: String,
            enum: [
                "pending_payment",
                "pending_verification",
                "processing",
                "shipped",
                "delivered",
                "cancelled"
            ],
            default: "pending_payment"
        },

        paymentStatus: {
            type: String,
            enum: ["pending", "paid", "failed", "refunded"],
            default: "pending"
        },

        razorpayOrderId: {
            type: String,
            default: ""
        },

        razorpayPaymentId: {
            type: String,
            default: ""
        },

        razorpaySignature: {
            type: String,
            default: ""
        },

        paymentFailedReason: {
            type: String,
            default: ""
        },

        paymentAttempts: {
            type: Number,
            default: 0,
            min: 0
        },

        paymentVerifiedAt: {
            type: Date,
            default: null
        },

        stockDeducted: {
            type: Boolean,
            default: false
        },

        stockReservedAt: {
            type: Date,
            default: null
        },

        stockReservationExpiresAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

orderSchema.index({
    stockReservationExpiresAt: 1,
    orderStatus: 1,
    paymentStatus: 1
});

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
