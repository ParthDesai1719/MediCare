
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    HeartPulse,
    ArrowLeft,
    Package,
    CalendarDays,
    ShoppingBag,
    ArrowRight
} from "lucide-react";

import API from "../services/api";
import "../styles/OrderHistory.css";

// Customer order history component
function OrderHistory() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Fetch customer's orders
    useEffect(() => {
        const fetchOrders = async () => {
            try {
                const response = await API.get("/orders/my-orders");
                setOrders(response.data.orders || []);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load your orders. Please try again."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, []);

    // Format date
    const formatDate = (date) => {
        if (!date) return "Date unavailable";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    // Format status text
    const formatStatus = (status) => {
        return status
            ? status.replace(/_/g, " ")
                .replace(/\b\w/g, char => char.toUpperCase())
            : "Not available";
    };

    return (
        <div className="order-history-page">

            {/* Navigation */}
            <nav className="order-history-navbar">
                <Link to="/" className="order-history-logo">
                    <HeartPulse size={28} />
                    MediCare
                </Link>

                <Link
                    to="/customer-dashboard"
                    className="order-history-back"
                >
                    <ArrowLeft size={17} />
                    My Account
                </Link>
            </nav>

            {/* Page Heading */}
            <section className="order-history-heading">
                <span>YOUR ACCOUNT</span>
                <h1>My Orders</h1>
                <p>View and track all your MediCare orders.</p>
            </section>

            {/* Loading */}
            {loading && (
                <div className="order-history-message">
                    Loading your orders...
                </div>
            )}

            {/* Error */}
            {!loading && error && (
                <div className="order-history-error">
                    {error}
                </div>
            )}

            {/* Empty Orders */}
            {!loading && !error && orders.length === 0 && (
                <div className="order-history-empty">
                    <ShoppingBag size={48} />

                    <h2>No Orders Yet</h2>

                    <p>
                        You haven't placed any orders yet.
                        Start exploring our medicines!
                    </p>

                    <Link to="/medicines">
                        Browse Medicines
                    </Link>
                </div>
            )}

            {/* Order List */}
            {!loading && !error && orders.length > 0 && (
                <section className="order-history-list">

                    <div className="order-history-count">
                        {orders.length}{" "}
                        {orders.length === 1 ? "Order" : "Orders"} Found
                    </div>

                    {orders.map((order) => (
                        <Link
                            to={`/my-orders/${order._id}`}
                            className="order-history-card"
                            key={order._id}
                            style={{
                                display: "block",
                                color: "inherit",
                                textDecoration: "none",
                                cursor: "pointer"
                            }}
                            aria-label={`View order ${order._id.slice(-8)}`}
                        >

                            {/* Order Header */}
                            <div className="order-history-card-header">
                                <div>
                                    <span>ORDER ID</span>

                                    <strong>
                                        #{order._id.slice(-8).toUpperCase()}
                                    </strong>
                                </div>

                                <div className="order-history-date">
                                    <CalendarDays size={16} />
                                    {formatDate(order.createdAt)}
                                </div>
                            </div>

                            {/* Medicines */}
                            <div className="order-history-items">
                                {order.items.map((item, index) => (
                                    <div
                                        className="order-history-item"
                                        key={item._id || index}
                                    >
                                        <div className="order-history-medicine-icon">
                                            <Package size={21} />
                                        </div>

                                        <div className="order-history-medicine-info">
                                            <strong>
                                                {item.medicine?.name ||
                                                    "Medicine unavailable"}
                                            </strong>

                                            <span>
                                                Quantity: {item.quantity}
                                            </span>
                                        </div>

                                        <strong className="order-history-item-price">
                                            ₹{(
                                                item.price * item.quantity
                                            ).toFixed(2)}
                                        </strong>
                                    </div>
                                ))}
                            </div>

                            {/* Order Status */}
                            <div className="order-history-status-grid">

                                <div>
                                    <span>Order Status</span>

                                    <strong className={`status-${order.orderStatus}`}>
                                        {formatStatus(order.orderStatus)}
                                    </strong>
                                </div>

                                <div>
                                    <span>Payment Status</span>

                                    <strong className={`status-${order.paymentStatus}`}>
                                        {formatStatus(order.paymentStatus)}
                                    </strong>
                                </div>

                                <div>
                                    <span>Prescription</span>

                                    <strong className={`status-${order.prescription?.status}`}>
                                        {formatStatus(order.prescription?.status)}
                                    </strong>
                                </div>

                            </div>

                            {/* Total and View Details */}
                            <div className="order-history-total">
                                <div>
                                    <span>Total Amount</span>

                                    <strong>
                                        ₹{Number(order.totalAmount).toFixed(2)}
                                    </strong>
                                </div>

                                <span
                                    style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "6px",
                                        color: "#0f766e",
                                        fontSize: "13px",
                                        fontWeight: "600"
                                    }}
                                >
                                    View Details
                                    <ArrowRight size={16} />
                                </span>
                            </div>

                        </Link>
                    ))}

                </section>
            )}

        </div>
    );
}

export default OrderHistory;
