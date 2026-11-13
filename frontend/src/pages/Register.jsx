
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    HeartPulse,
    User,
    Mail,
    Lock,
    Eye,
    EyeOff,
    Phone
} from "lucide-react";

import API from "../services/api";
import "../styles/Register.css";

// Registration page component
function Register() {
    const navigate = useNavigate();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Handle registration form submission
    const handleRegister = async (e) => {
        e.preventDefault();
        setError("");

        if (password !== confirmPassword) {
            setError("Passwords do not match!");
            return;
        }

        if (password.length < 6) {
            setError("Password must be at least 6 characters.");
            return;
        }

        setLoading(true);

        try {
            // Register customer in the backend
            const response = await API.post("/auth/register", {
                name: name.trim(),
                email: email.trim().toLowerCase(),
                password
            });

            const { token, user } = response.data;

            if (!token || !user || user.role !== "customer") {
                throw new Error("Invalid registration response from server.");
            }

            // Save authentication details
            localStorage.setItem("token", token);
            localStorage.setItem("user", JSON.stringify(user));

            // Update Axios authorization header
            API.defaults.headers.common["Authorization"] = `Bearer ${token}`;

            // Redirect to customer home/dashboard
            navigate("/", { replace: true });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Registration failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="register-page">

            <div className="register-card">

                {/* Logo */}
                <Link to="/" className="register-logo">
                    <HeartPulse size={35} />
                    <span>MediCare</span>
                </Link>

                <h2>Create Account</h2>

                <p className="register-subtitle">
                    Join MediCare and manage your healthcare easily
                </p>

                {/* Registration Form */}
                <form onSubmit={handleRegister}>

                    {/* Full Name */}
                    <div className="register-input-group">
                        <label>Full Name</label>

                        <div className="register-input">
                            <User size={19} />

                            <input
                                type="text"
                                placeholder="Enter your full name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    {/* Email */}
                    <div className="register-input-group">
                        <label>Email Address</label>

                        <div className="register-input">
                            <Mail size={19} />

                            <input
                                type="email"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    {/* Phone */}
                    <div className="register-input-group">
                        <label>Phone Number</label>

                        <div className="register-input">
                            <Phone size={19} />

                            <input
                                type="tel"
                                placeholder="Enter your phone number"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Password */}
                    <div className="register-input-group">
                        <label>Password</label>

                        <div className="register-input">
                            <Lock size={19} />

                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="Create a password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                minLength={6}
                                required
                            />

                            <button
                                type="button"
                                className="register-password-toggle"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? (
                                    <EyeOff size={19} />
                                ) : (
                                    <Eye size={19} />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Confirm Password */}
                    <div className="register-input-group">
                        <label>Confirm Password</label>

                        <div className="register-input">
                            <Lock size={19} />

                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                placeholder="Confirm your password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                            />

                            <button
                                type="button"
                                className="register-password-toggle"
                                onClick={() =>
                                    setShowConfirmPassword(!showConfirmPassword)
                                }
                            >
                                {showConfirmPassword ? (
                                    <EyeOff size={19} />
                                ) : (
                                    <Eye size={19} />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <p className="register-error">
                            {error}
                        </p>
                    )}

                    {/* Submit Button */}
                    <button
                        type="submit"
                        className="register-submit-btn"
                        disabled={loading}
                    >
                        {loading ? "Creating Account..." : "Create Account"}
                    </button>

                </form>

                {/* Login Link */}
                <p className="register-login-link">
                    Already have an account?
                    <Link to="/login"> Login</Link>
                </p>

                <Link to="/" className="register-back-home">
                    Back to Home
                </Link>

            </div>

        </div>
    );
}

export default Register;
