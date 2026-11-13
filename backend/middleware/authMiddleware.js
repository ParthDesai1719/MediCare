
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Check whether user is logged in
const protect = async (req, res, next) => {
    try {
        let token;

        // Get token from request header
        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith("Bearer")
        ) {
            token = req.headers.authorization.split(" ")[1];
        }

        // Check whether token exists
        if (!token) {
            return res.status(401).json({
                message: "Not authorized, no token provided"
            });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Find user in database
        req.user = await User.findById(decoded.id).select("-password");

        if (!req.user) {
            return res.status(401).json({
                message: "User not found"
            });
        }

        // Continue to next function
        next();

    } catch (error) {
        res.status(401).json({
            message: "Not authorized, invalid token"
        });
    }
};

// Allow only admin
const adminOnly = (req, res, next) => {
    if (req.user && req.user.role === "admin") {
        next();
    } else {
        res.status(403).json({
            message: "Access denied. Admin only."
        });
    }
};

// Allow only pharmacist
const pharmacistOnly = (req, res, next) => {
    if (req.user && req.user.role === "pharmacist") {
        next();
    } else {
        res.status(403).json({
            message: "Access denied. Pharmacist only."
        });
    }
};

// Export middleware functions
module.exports = {
    protect,
    adminOnly,
    pharmacistOnly
};
