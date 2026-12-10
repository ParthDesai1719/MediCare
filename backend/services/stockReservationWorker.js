
const mongoose = require("mongoose");
const Order = require("../models/Order");

const {
    restoreMedicineStock
} = require("../controllers/stockHelper");

const WORKER_INTERVAL = 10 * 1000;

let workerInterval = null;
let isRunning = false;

const processExpiredReservations = async () => {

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

                    if (!order) {
                        return;
                    }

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

                    order.stockDeducted = false;
                    order.orderStatus = "cancelled";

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

const startStockReservationWorker = async () => {

    if (workerInterval) {
        console.log("Stock Reservation Worker is already running");
        return;
    }

    console.log("Starting Stock Reservation Worker...");

    await processExpiredReservations();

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
