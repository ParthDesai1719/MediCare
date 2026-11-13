
const Medicine = require("../models/Medicine");

// Check available non-expired stock
const checkMedicineStock = async (medicineId, requestedQuantity, session) => {
    if (!Number.isInteger(requestedQuantity) || requestedQuantity < 1) {
        throw new Error("Invalid medicine quantity");
    }

    const medicine = await Medicine.findById(medicineId).session(session);

    if (!medicine) {
        throw new Error("Medicine not found");
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let availableStock = 0;

    for (const batch of medicine.batches) {
        const expiryDate = new Date(batch.expiryDate);

        if (expiryDate >= today && batch.quantity > 0) {
            availableStock += batch.quantity;
        }
    }

    if (availableStock < requestedQuantity) {
        throw new Error("Insufficient stock for " + medicine.name);
    }

    return medicine;
};

// Deduct stock using FEFO and record batch allocations
const deductMedicineStock = async (medicineId, requestedQuantity, session) => {
    const medicine = await checkMedicineStock(
        medicineId,
        requestedQuantity,
        session
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const availableBatches = medicine.batches
        .filter(batch => {
            const expiryDate = new Date(batch.expiryDate);

            return expiryDate >= today && batch.quantity > 0;
        })
        .sort((a, b) => {
            return new Date(a.expiryDate) - new Date(b.expiryDate);
        });

    let remainingQuantity = requestedQuantity;

    const allocations = [];

    for (const batch of availableBatches) {
        if (remainingQuantity <= 0) {
            break;
        }

        const deductedQuantity = Math.min(
            batch.quantity,
            remainingQuantity
        );

        batch.quantity -= deductedQuantity;
        remainingQuantity -= deductedQuantity;

        allocations.push({
            batchId: batch._id,
            batchNumber: batch.batchNumber,
            quantity: deductedQuantity
        });
    }

    if (remainingQuantity > 0) {
        throw new Error("Insufficient stock for " + medicine.name);
    }

    await medicine.save({ session });

    return allocations;
};

// Restore stock to the original batches
const restoreMedicineStock = async (medicineId, allocations, session) => {
    if (!Array.isArray(allocations) || allocations.length === 0) {
        throw new Error("Batch allocations not found");
    }

    const medicine = await Medicine.findById(medicineId).session(session);

    if (!medicine) {
        throw new Error("Medicine not found");
    }

    for (const allocation of allocations) {
        const batch = medicine.batches.id(allocation.batchId);

        if (!batch) {
            throw new Error(
                "Original batch " + allocation.batchNumber + " not found"
            );
        }

        if (
            !Number.isInteger(allocation.quantity) ||
            allocation.quantity < 1
        ) {
            throw new Error("Invalid batch allocation quantity");
        }

        batch.quantity += allocation.quantity;
    }

    await medicine.save({ session });

    return medicine;
};

module.exports = {
    checkMedicineStock,
    deductMedicineStock,
    restoreMedicineStock
};
