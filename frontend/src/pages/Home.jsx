
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    Search,
    ShoppingCart,
    HeartPulse,
    ShieldCheck,
    Truck,
    Pill,
    ArrowRight,
    LogOut,
    User
} from "lucide-react";

import API from "../services/api";
import "../styles/App.css";

// Home page component
function Home() {
    const [search, setSearch] = useState("");
    const navigate = useNavigate();

    // Get logged-in user information
    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }

    const token = localStorage.getItem("token");
    const isCustomer = Boolean(token && user?.role === "customer");

    // Handle homepage medicine search
    const handleSearch = (e) => {
        e.preventDefault();

        const searchTerm = search.trim();

        if (searchTerm) {
            navigate(`/medicines?search=${encodeURIComponent(searchTerm)}`);
        } else {
            navigate("/medicines");
        }
    };

    // Handle customer logout
    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        delete API.defaults.headers.common.Authorization;

        navigate("/", { replace: true });
    };

    return (
        <div className="app">

            {/* Navbar */}
            <nav className="navbar">

                <Link to="/" className="logo">
                    <HeartPulse size={30} />
                    <span>MediCare</span>
                </Link>

                <div className="nav-links">
                    <Link to="/">Home</Link>
                    <Link to="/medicines">Medicines</Link>

                    {isCustomer && (
                        <Link to="/customer-dashboard">
                            My Account
                        </Link>
                    )}
                </div>

                <div className="nav-actions">

                    {!isCustomer ? (
                        <>
                            <Link to="/login" className="login-btn">
                                Login
                            </Link>

                            <Link to="/register" className="register-btn">
                                Register
                            </Link>
                        </>
                    ) : (
                        <>
                            <Link to="/customer-dashboard" className="login-btn">
                                <User size={17} />
                                Account
                            </Link>

                            <Link to="/cart" className="cart-btn">
                                <ShoppingCart size={19} />
                                Cart
                            </Link>

                            <button
                                type="button"
                                className="home-logout-btn"
                                onClick={handleLogout}
                            >
                                <LogOut size={17} />
                                Logout
                            </button>
                        </>
                    )}

                </div>
            </nav>

            {/* Hero Section */}
            <section className="hero">
                <div className="hero-content">

                    <span className="hero-tag">
                        Your Health, Our Priority
                    </span>

                    <h1>
                        Healthcare Made
                        <span> Simple & Accessible</span>
                    </h1>

                    <p>
                        Find medicines, manage prescriptions and order
                        healthcare products from the comfort of your home.
                    </p>

                    {/* Medicine Search */}
                    <form className="search-box" onSubmit={handleSearch}>
                        <Search size={21} />

                        <input
                            type="text"
                            placeholder="Search medicines..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                        <button type="submit">Search</button>
                    </form>

                    <div className="hero-features">
                        <span>
                            <ShieldCheck size={17} />
                            Verified Medicines
                        </span>

                        <span>
                            <Truck size={17} />
                            Easy Ordering
                        </span>
                    </div>

                </div>

                <div className="hero-image">
                    <div className="hero-icon">
                        <HeartPulse size={110} />
                    </div>

                    <div className="floating-card">
                        <Pill size={24} />

                        <div>
                            <strong>Healthcare</strong>
                            <small>Made Simple</small>
                        </div>
                    </div>
                </div>
            </section>

            {/* Categories Section */}
            <section className="categories section">
                <div className="section-heading">
                    <div>
                        <span className="section-tag">Explore</span>
                        <h2>Shop by Category</h2>
                    </div>

                    <Link to="/medicines">
                        View All <ArrowRight size={17} />
                    </Link>
                </div>

                <div className="category-grid">
                    {["Pain Relief", "Antibiotics", "Vitamins", "Healthcare"].map(
                        (category, index) => (
                            <div className="category-card" key={index}>
                                <div className="category-icon">
                                    <Pill size={30} />
                                </div>

                                <h3>{category}</h3>
                                <p>Explore medicines</p>
                            </div>
                        )
                    )}
                </div>
            </section>

            {/* Features Section */}
            <section className="features section">

                <div className="feature-card">
                    <ShieldCheck size={32} />
                    <h3>Verified Medicines</h3>
                    <p>
                        Prescription verification for required medicines.
                    </p>
                </div>

                <div className="feature-card">
                    <Truck size={32} />
                    <h3>Easy Ordering</h3>
                    <p>
                        Convenient medicine ordering and order tracking.
                    </p>
                </div>

                <div className="feature-card">
                    <HeartPulse size={32} />
                    <h3>Healthcare First</h3>
                    <p>
                        A simple platform designed around your healthcare needs.
                    </p>
                </div>

            </section>

            {/* Footer */}
            <footer className="footer">
                <Link to="/" className="logo">
                    <HeartPulse size={25} />
                    MediCare
                </Link>

                <p>© 2026 MediCare. Your Health, Our Priority.</p>
            </footer>

        </div>
    );
}

export default Home;
