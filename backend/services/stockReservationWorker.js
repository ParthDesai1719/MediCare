
const mongoose = require("mongoose");
const Order = require("../models/Order");

const {
    restoreMedicineStock
} = require("../controllers/stockHelper");

// Check for expired reservations every 10 seconds
const WORKER_INTERVAL = 10 * 1000;

let workerInterval = null;
let isRunning = false;

// Process expired unpaid stock reservations
const processExpiredReservations = async () => {

    // Prevent overlapping executions in the same server process
    if (isRunning) {
        return;
    }

    isRunning = true;

    try {
        let processedCount = 0;

        while (true) {
            const session = await mongoose.startSession();

            try {
                let processedOrder = false;

                await session.withTransaction(async () => {

                    const now = new Date();

                    // Find one expired, unpaid reservation
                    const order = await Order.findOne({
                        orderStatus: "pending_payment",
                        paymentStatus: { $ne: "paid" },
                        stockDeducted: true,
                        stockReservationExpiresAt: {
                            $ne: null,
                            $lte: now
                        }
                    })
                        .sort({ stockReservationExpiresAt: 1 })
                        .session(session);

                    // No more expired reservations
                    if (!order) {
                        return;
                    }

                    // Restore stock to its original batches
                    for (const item of order.items) {

                        if (
                            !item.batchAllocations ||
                            item.batchAllocations.length === 0
                        ) {
                            throw new Error(
                                `Batch allocations missing for order ${order._id}`
                            );
                        }

                        await restoreMedicineStock(
                            item.medicine,
                            item.batchAllocations,
                            session
                        );
                    }

                    // Mark order as cancelled after stock restoration
                    order.stockDeducted = false;
                    order.orderStatus = "cancelled";

                    // Clear reservation timestamps
                    order.stockReservedAt = null;
                    order.stockReservationExpiresAt = null;

                    await order.save({ session });

                    processedOrder = true;
                });

                if (!processedOrder) {
                    break;
                }

                processedCount++;

            } catch (error) {
                console.error(
                    "Stock Reservation Transaction Error:",
                    error.message
                );

                // Stop this sweep if an order cannot be processed.
                // It can be investigated and retried on the next interval.
                break;

            } finally {
                await session.endSession();
            }
        }

        if (processedCount > 0) {
            console.log(
                `Stock Reservation Worker: ${processedCount} expired order(s) cancelled and stock released`
            );
        }

    } catch (error) {
        console.error(
            "Stock Reservation Worker Error:",
            error.message
        );

    } finally {
        isRunning = false;
    }
};

// Start the stock reservation worker
const startStockReservationWorker = async () => {

    if (workerInterval) {
        console.log("Stock Reservation Worker is already running");
        return;
    }

    console.log("Starting Stock Reservation Worker...");

    // Process reservations that expired while the server was offline
    await processExpiredReservations();

    // Continue checking every 10 seconds
    workerInterval = setInterval(() => {
        processExpiredReservations();
    }, WORKER_INTERVAL);

    console.log(
        "Stock Reservation Worker running. Checking every 10 seconds."
    );
};

module.exports = {
    startStockReservationWorker,
    processExpiredReservations
};
