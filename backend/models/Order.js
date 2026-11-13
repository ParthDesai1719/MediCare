
const mongoose = require("mongoose");

// Track which batches supplied an order item
const batchAllocationSchema = new mongoose.Schema(
    {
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
    }
);

// Define individual order item schema
const orderItemSchema = new mongoose.Schema(
    {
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
    }
);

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
                "pending_verification",
                "processing",
                "shipped",
                "delivered",
                "cancelled"
            ],
            default: "pending_verification"
        },

        paymentStatus: {
            type: String,
            enum: ["pending", "paid", "failed", "refunded"],
            default: "pending"
        },

        stockDeducted: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

// Create and export Order Model
const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
