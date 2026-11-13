
const mongoose = require("mongoose");

// Define Batch Schema
const batchSchema = new mongoose.Schema(
    {
        batchNumber: {
            type: String,
            required: true,
            trim: true
        },

        quantity: {
            type: Number,
            required: true,
            min: 0
        },

        expiryDate: {
            type: Date,
            required: true
        }
    }
);

// Define Medicine Schema
const medicineSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true
        },

        category: {
            type: String,
            required: true
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        image: {
            type: String,
            default: ""
        },

        rxRequired: {
            type: Boolean,
            default: false
        },

        batches: {
            type: [batchSchema],
            default: []
        }
    },
    {
        timestamps: true
    }
);

// Create and export Medicine Model
const Medicine = mongoose.model("Medicine", medicineSchema);

module.exports = Medicine;

