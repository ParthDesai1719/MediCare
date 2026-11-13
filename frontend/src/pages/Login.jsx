
import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

import {
    HeartPulse,
    Mail,
    Lock,
    Eye,
    EyeOff
} from "lucide-react";

import API from "../services/api";
import "../styles/Login.css";

// Login page component
function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();

    // Remember the originally requested page
    const redirectPath = location.state?.from?.pathname;

    // Handle login form submission
    const handleLogin = async (e) => {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            // Send login details to backend
            const response = await API.post("/auth/login", {
                email,
                password
            });

            const { token, user } = response.data;

            // Save login information
            localStorage.setItem("token", token);
            localStorage.setItem("user", JSON.stringify(user));

            // Set authorization header
            API.defaults.headers.common["Authorization"] =
                `Bearer ${token}`;

            // Role-based dashboard redirection
            let dashboardPath = "/";

            if (user.role === "customer") {
                dashboardPath = "/customer-dashboard";
            } else if (user.role === "pharmacist") {
                dashboardPath = "/pharmacist/dashboard";
            } else if (user.role === "admin") {
                dashboardPath = "/admin/dashboard";
            }

            // Preserve requested page only when it belongs
            // to the user's own role
            const validRedirect =
                user.role === "pharmacist" &&
                redirectPath?.startsWith("/pharmacist/");

            const validCustomerRedirect =
                user.role === "customer" &&
                (
                    redirectPath === "/customer-dashboard" ||
                    redirectPath === "/cart" ||
                    redirectPath === "/checkout" ||
                    redirectPath === "/my-orders" ||
                    redirectPath?.startsWith("/my-orders/")
                );

            const destination =
                validRedirect || validCustomerRedirect
                    ? redirectPath
                    : dashboardPath;

            navigate(destination, { replace: true });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Login failed. Please check your credentials."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">

            <div className="login-card">

                {/* Logo */}
                <Link to="/" className="login-logo">
                    <HeartPulse size={35} />
                    <span>MediCare</span>
                </Link>

                <h2>Welcome Back!</h2>

                <p className="login-subtitle">
                    Sign in to continue to your account
                </p>

                {/* Login Form */}
                <form onSubmit={handleLogin}>

                    {/* Email */}
                    <div className="login-input-group">
                        <label>Email Address</label>

                        <div className="login-input">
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

                    {/* Password */}
                    <div className="login-input-group">
                        <label>Password</label>

                        <div className="login-input">
                            <Lock size={19} />

                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />

                            <button
                                type="button"
                                className="password-toggle"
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

                    {/* Error Message */}
                    {error && (
                        <p className="login-error">
                            {error}
                        </p>
                    )}

                    {/* Login Button */}
                    <button
                        type="submit"
                        className="login-submit-btn"
                        disabled={loading}
                    >
                        {loading ? "Signing In..." : "Login"}
                    </button>

                </form>

                {/* Registration Link */}
                <p className="register-link">
                    Don't have an account?
                    <Link to="/register"> Create Account</Link>
                </p>

                {/* Back to Home */}
                <Link to="/" className="back-home">
                    Back to Home
                </Link>

            </div>

        </div>
    );
}

export default Login;
