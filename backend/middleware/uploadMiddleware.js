
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Set the upload folder
const uploadFolder = path.join(__dirname, "../uploads/prescriptions");

// Create folder if it does not exist
if (!fs.existsSync(uploadFolder)) {
    fs.mkdirSync(uploadFolder, { recursive: true });
}

// Set where uploaded files will be stored
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadFolder);
    },

    filename: (req, file, cb) => {
        const uniqueName = Date.now() + "-" +
            Math.round(Math.random() * 1000000) +
            path.extname(file.originalname).toLowerCase();

        cb(null, uniqueName);
    }
});

// Check allowed file types
const fileFilter = (req, file, cb) => {
    const allowedTypes = {
        ".pdf": "application/pdf",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png"
    };

    const extension = path.extname(file.originalname).toLowerCase();
    const expectedMimeType = allowedTypes[extension];

    if (expectedMimeType && file.mimetype === expectedMimeType) {
        cb(null, true);
    } else {
        cb(new Error("Only PDF, JPG and PNG files are allowed"), false);
    }
};

// Configure multer
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

module.exports = upload;
