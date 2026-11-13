
const mongoose = require("mongoose");

// Track which batches supplied an order item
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

// Define individual order item schema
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

    // Record the exact batches used for this item
    batchAllocations: {
        type: [batchAllocationSchema],
        default: []
    }
});

// Define prescription schema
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

// Define delivery address snapshot schema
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

// Define main Order Schema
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

        // Delivery address saved with this particular order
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

        // Order lifecycle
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

        // Payment lifecycle
        paymentStatus: {
            type: String,
            enum: ["pending", "paid", "failed", "refunded"],
            default: "pending"
        },

        // Razorpay transaction information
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

        // Inventory tracking
        stockDeducted: {
            type: Boolean,
            default: false
        },

        // Stock reservation tracking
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

// Index for finding expired unpaid stock reservations
orderSchema.index({
    stockReservationExpiresAt: 1,
    orderStatus: 1,
    paymentStatus: 1
});

// Create and export Order Model
const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
