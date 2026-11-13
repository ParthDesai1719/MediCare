
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Register a new customer
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check whether all fields are entered
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please fill all fields"
            });
        }

        // Check password length
        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingUser) {
            return res.status(400).json({
                message: "Email already registered"
            });
        }

        // Encrypt password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create new user
        const newUser = new User({
            name: name,
            email: email,
            password: hashedPassword,
            role: "customer"
        });

        // Save user in database
        await newUser.save();

        // Generate JWT token
        const token = jwt.sign(
            { id: newUser._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.status(201).json({
            message: "Registration successful",
            token: token,
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            }
        });

    } catch (error) {
        console.error("Registration Error:", error.message);

        res.status(500).json({
            message: "Server error during registration"
        });
    }
};


// Login existing customer
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check whether fields are entered
        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter email and password"
            });
        }

        // Find user by email
        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        // Check whether user exists
        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Compare entered password with stored password
        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        // Send successful login response
        res.status(200).json({
            message: "Login successful",
            token: token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login Error:", error.message);

        res.status(500).json({
            message: "Server error during login"
        });
    }
};


// Create a new pharmacist account
const createPharmacist = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please fill all fields"
            });
        }

        // Check password length
        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });
        }

        // Check whether email already exists
        const existingUser = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingUser) {
            return res.status(400).json({
                message: "Email already registered"
            });
        }

        // Encrypt password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create pharmacist
        const pharmacist = new User({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password: hashedPassword,
            role: "pharmacist"
        });

        await pharmacist.save();

        res.status(201).json({
            message: "Pharmacist account created successfully",
            pharmacist: {
                id: pharmacist._id,
                name: pharmacist.name,
                email: pharmacist.email,
                role: pharmacist.role
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};


// Get customer's saved delivery address
const getSavedAddress = async (req, res) => {
    try {
        if (req.user.role !== "customer") {
            return res.status(403).json({
                message: "Only customers can access saved addresses"
            });
        }

        const user = await User.findById(req.user._id)
            .select("savedAddress");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            success: true,
            savedAddress: user.savedAddress
        });

    } catch (error) {
        console.error("Get Address Error:", error.message);

        res.status(500).json({
            message: "Unable to retrieve saved address"
        });
    }
};


// Save or update customer's delivery address
const saveAddress = async (req, res) => {
    try {
        if (req.user.role !== "customer") {
            return res.status(403).json({
                message: "Only customers can save delivery addresses"
            });
        }

        const { phone, addressLine, city, state, pincode } = req.body;

        // Validate required fields
        if (!phone || !addressLine || !city || !state || !pincode) {
            return res.status(400).json({
                message: "Please fill all delivery address fields"
            });
        }

        // Validate Indian mobile number
        if (!/^[6-9]\d{9}$/.test(phone.trim())) {
            return res.status(400).json({
                message: "Please enter a valid 10-digit mobile number"
            });
        }

        // Validate Indian PIN code
        if (!/^[1-9]\d{5}$/.test(pincode.trim())) {
            return res.status(400).json({
                message: "Please enter a valid 6-digit PIN code"
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // Update reusable saved address
        user.savedAddress = {
            phone: phone.trim(),
            addressLine: addressLine.trim(),
            city: city.trim(),
            state: state.trim(),
            pincode: pincode.trim()
        };

        await user.save();

        res.status(200).json({
            success: true,
            message: "Delivery address saved successfully",
            savedAddress: user.savedAddress
        });

    } catch (error) {
        console.error("Save Address Error:", error.message);

        res.status(500).json({
            message: "Unable to save delivery address"
        });
    }
};


// Export controllers
module.exports = {
    registerUser,
    loginUser,
    createPharmacist,
    getSavedAddress,
    saveAddress
};
