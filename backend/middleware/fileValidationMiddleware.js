
const fs = require("fs");
const path = require("path");

// Validate the actual contents of an uploaded file
const validatePrescriptionFile = async (req, res, next) => {
    try {
        // No uploaded file to validate
        if (!req.file) {
            return next();
        }

        // Import file-type (ES module)
        const { fileTypeFromFile } = await import("file-type");

        // Detect actual file type using file contents
        const detectedType = await fileTypeFromFile(req.file.path);

        const allowedTypes = [
            "application/pdf",
            "image/jpeg",
            "image/png"
        ];

        if (!detectedType || !allowedTypes.includes(detectedType.mime)) {
            await fs.promises.unlink(req.file.path);

            return res.status(400).json({
                message: "Invalid prescription file. Upload a genuine PDF, JPG or PNG."
            });
        }

        next();

    } catch (error) {
        console.error("File Validation Error:", error.message);

        // Remove uploaded file if validation fails
        if (req.file && fs.existsSync(req.file.path)) {
            await fs.promises.unlink(req.file.path).catch(() => {});
        }

        res.status(500).json({
            message: "Error validating prescription file"
        });
    }
};

module.exports = validatePrescriptionFile;
