import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  HeartPulse,
  User,
  Mail,
  MapPin,
  ShoppingCart,
  Pill,
  LogOut,
  ArrowRight,
  Package,
  Home,
} from "lucide-react";

import API from "../services/api";
import "../styles/CustomerDashboard.css";

// Customer dashboard component
function CustomerDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [address, setAddress] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load customer details and saved address
  useEffect(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem("user") || "null");

      if (!savedUser || savedUser.role !== "customer") {
        navigate("/login", { replace: true });
        return;
      }

      setUser(savedUser);
    } catch {
      navigate("/login", { replace: true });
      return;
    }

    const fetchAddress = async () => {
      try {
        const response = await API.get("/auth/address");
        setAddress(response.data.savedAddress || null);
      } catch (error) {
        console.error("Unable to load saved address:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAddress();
  }, [navigate]);

  // Logout customer
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    delete API.defaults.headers.common.Authorization;

    navigate("/", { replace: true });
  };

  if (!user || loading) {
    return (
      <div className="customer-dashboard-loading">
        Loading your dashboard...
      </div>
    );
  }

  return (
    <div className="customer-dashboard">
      {/* Dashboard Navigation */}
      <nav className="dashboard-navbar">
        <Link to="/" className="dashboard-logo">
          <HeartPulse size={29} />
          <span>MediCare</span>
        </Link>

        <div className="dashboard-nav-actions">
          {/* Home Button */}
          <Link to="/" className="dashboard-home-link">
            <Home size={17} />
            Home
          </Link>

          <Link to="/medicines">Medicines</Link>

          <Link to="/cart" className="dashboard-cart-link">
            <ShoppingCart size={18} />
            Cart
          </Link>

          <button
            type="button"
            className="dashboard-logout"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </nav>

      {/* Welcome Section */}
      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">CUSTOMER ACCOUNT</span>

          <h1>Welcome, {user.name}!</h1>

          <p>Manage your account and access your MediCare services.</p>
        </div>

        <div className="dashboard-welcome-icon">
          <HeartPulse size={65} />
        </div>
      </section>

      {/* Dashboard Content */}
      <div className="dashboard-content">
        {/* Account Information */}
        <section className="dashboard-card">
          <div className="dashboard-card-heading">
            <User size={22} />
            <h2>Account Information</h2>
          </div>

          <div className="dashboard-info-row">
            <div className="dashboard-info-icon">
              <User size={19} />
            </div>

            <div>
              <span>Full Name</span>
              <strong>{user.name}</strong>
            </div>
          </div>

          <div className="dashboard-info-row">
            <div className="dashboard-info-icon">
              <Mail size={19} />
            </div>

            <div>
              <span>Email Address</span>
              <strong>{user.email}</strong>
            </div>
          </div>

          <div className="dashboard-role">Customer Account</div>
        </section>

        {/* Saved Delivery Address */}
        <section className="dashboard-card">
          <div className="dashboard-card-heading">
            <MapPin size={22} />
            <h2>Saved Delivery Address</h2>
          </div>

          {address?.addressLine ? (
            <div className="dashboard-address">
              <strong>{address.phone}</strong>

              <p>{address.addressLine}</p>

              <p>
                {address.city}, {address.state} - {address.pincode}
              </p>
            </div>
          ) : (
            <div className="dashboard-empty-address">
              <MapPin size={30} />
              <p>You haven't saved a delivery address yet.</p>
            </div>
          )}

          <Link to="/checkout" className="dashboard-text-link">
            {address?.addressLine
              ? "Update address during checkout"
              : "Add address during checkout"}

            <ArrowRight size={16} />
          </Link>
        </section>
      </div>

      {/* Quick Actions */}
      <section className="dashboard-quick-section">
        <h2>Quick Actions</h2>

        <div className="dashboard-action-grid">
          <Link to="/medicines" className="dashboard-action-card">
            <div className="dashboard-action-icon">
              <Pill size={25} />
            </div>

            <h3>Browse Medicines</h3>
            <p>Explore available medicines.</p>

            <ArrowRight size={18} />
          </Link>

          <Link to="/cart" className="dashboard-action-card">
            <div className="dashboard-action-icon">
              <ShoppingCart size={25} />
            </div>

            <h3>My Cart</h3>
            <p>Review your selected medicines.</p>

            <ArrowRight size={18} />
          </Link>

          <Link to="/checkout" className="dashboard-action-card">
            <div className="dashboard-action-icon">
              <Package size={25} />
            </div>

            <h3>Checkout</h3>
            <p>Continue with your order.</p>

            <ArrowRight size={18} />
          </Link>

          <Link to="/my-orders" className="dashboard-action-card">
            <div className="dashboard-action-icon">
              <Package size={25} />
            </div>

            <h3>My Orders</h3>
            <p>View your previous orders and track their status.</p>

            <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Dashboard Footer */}
      <footer className="dashboard-footer">
        © 2026 MediCare. Your Health, Our Priority.
      </footer>
    </div>
  );
}

export default CustomerDashboard;
