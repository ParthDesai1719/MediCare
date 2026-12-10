
const Medicine = require("../models/Medicine");

const addMedicine = async (req, res) => {
    try {
        const {
            name,
            description,
            category,
            price,
            image,
            rxRequired,
            batches
        } = req.body;

        if (!name || !description || !category || price === undefined) {
            return res.status(400).json({
                message: "Please enter all required fields"
            });
        }

        const medicine = new Medicine({
            name,
            description,
            category,
            price,
            image,
            rxRequired,
            batches
        });

        await medicine.save();

        res.status(201).json({
            message: "Medicine added successfully",
            medicine: medicine
        });

    } catch (error) {
        console.error("Add Medicine Error:", error.message);

        res.status(500).json({
            message: "Error adding medicine"
        });
    }
};

const getMedicines = async (req, res) => {
    try {
        const medicines = await Medicine.find();

        res.status(200).json({
            count: medicines.length,
            medicines: medicines
        });

    } catch (error) {
        res.status(500).json({
            message: "Error fetching medicines"
        });
    }
};

const searchMedicines = async (req, res) => {
    try {
        const search = req.query.search || "";

        const medicines = await Medicine.find({
            $or: [
                { name: { $regex: search, $options: "i" } },
                { category: { $regex: search, $options: "i" } }
            ]
        });

        res.status(200).json({
            count: medicines.length,
            medicines: medicines
        });

    } catch (error) {
        res.status(500).json({
            message: "Error searching medicines"
        });
    }
};

const getMedicineById = async (req, res) => {
    try {
        const medicine = await Medicine.findById(req.params.id);

        if (!medicine) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        res.status(200).json({
            medicine: medicine
        });

    } catch (error) {
        res.status(500).json({
            message: "Error fetching medicine"
        });
    }
};

const updateMedicine = async (req, res) => {
    try {
        const medicine = await Medicine.findById(req.params.id);

        if (!medicine) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        medicine.name = req.body.name || medicine.name;
        medicine.description = req.body.description || medicine.description;
        medicine.category = req.body.category || medicine.category;
        medicine.price = req.body.price ?? medicine.price;
        medicine.image = req.body.image ?? medicine.image;
        medicine.rxRequired = req.body.rxRequired ?? medicine.rxRequired;

        await medicine.save();

        res.status(200).json({
            message: "Medicine updated successfully",
            medicine: medicine
        });

    } catch (error) {
        res.status(500).json({
            message: "Error updating medicine"
        });
    }
};

module.exports = {
    addMedicine,
    getMedicines,
    searchMedicines,
    getMedicineById,
    updateMedicine
};