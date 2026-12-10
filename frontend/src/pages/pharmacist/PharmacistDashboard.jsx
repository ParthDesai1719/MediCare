
import { useEffect, useState } from "react";
import { API_BASE_URL } from "../../services/api";
import "./PharmacistDashboard.css";

const API_URL = `${API_BASE_URL}/pharmacist`;

function PharmacistDashboard() {
    const [stats, setStats] = useState({
        pendingPrescriptions: 0,
        approvedPrescriptions: 0,
        totalOrders: 0,
        processingOrders: 0
    });

    const [recentOrders, setRecentOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            setError("");

            const token = localStorage.getItem("token");

            const response = await fetch(
                `${API_URL}/dashboard-stats`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to load dashboard"
                );
            }

            setStats(data.stats);
            setRecentOrders(data.recentOrders || []);

        } catch (err) {
            setError(err.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const statCards = [
        {
            title: "Pending Prescriptions",
            value: stats.pendingPrescriptions,
            icon: "📋",
            color: "orange"
        },
        {
            title: "Approved Prescriptions",
            value: stats.approvedPrescriptions,
            icon: "✓",
            color: "green"
        },
        {
            title: "Total Orders",
            value: stats.totalOrders,
            icon: "🛒",
            color: "blue"
        },
        {
            title: "Processing Orders",
            value: stats.processingOrders,
            icon: "📦",
            color: "purple"
        }
    ];

    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const getStatusClass = (status) => {
        return (status || "unknown")
            .toLowerCase()
            .replace(/_/g, "-");
    };

    return (
        <div className="pharmacist-dashboard">

            <div className="dashboard-heading">
                <div>
                    <h1>Dashboard Overview</h1>
                    <p>
                        Welcome to your MediCare pharmacist dashboard.
                        Here's what's happening today.
                    </p>
                </div>

                <button
                    className="dashboard-refresh-btn"
                    onClick={fetchDashboardData}
                    disabled={loading}
                >
                    ↻ {loading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {error && (
                <div className="dashboard-error">
                    {error}
                    <button onClick={fetchDashboardData}>
                        Try Again
                    </button>
                </div>
            )}

            <div className="dashboard-stats-grid">
                {statCards.map((card) => (
                    <div
                        className="dashboard-stat-card"
                        key={card.title}
                    >
                        <div className="stat-card-top">
                            <span>{card.title}</span>
                            <div className={`stat-icon ${card.color}`}>
                                {card.icon}
                            </div>
                        </div>

                        <h2>
                            {loading ? "—" : card.value}
                        </h2>

                        <p>Live database count</p>
                    </div>
                ))}
            </div>

            <div className="recent-orders-section">
                <div className="recent-orders-heading">
                    <div>
                        <h2>Recent Orders</h2>
                        <p>Latest orders received by MediCare</p>
                    </div>

                    <span className="recent-orders-count">
                        {recentOrders.length} Orders
                    </span>
                </div>

                {loading ? (
                    <div className="dashboard-empty">
                        Loading recent orders...
                    </div>
                ) : recentOrders.length === 0 ? (
                    <div className="dashboard-empty">
                        No orders found.
                    </div>
                ) : (
                    <div className="orders-table-wrapper">
                        <table className="recent-orders-table">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Customer</th>
                                    <th>Amount</th>
                                    <th>Payment</th>
                                    <th>Order Status</th>
                                    <th>Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {recentOrders.map((order) => (
                                    <tr key={order._id}>
                                        <td>
                                            #{order._id?.slice(-6).toUpperCase()}
                                        </td>

                                        <td>
                                            <div className="customer-info">
                                                <strong>
                                                    {order.customer?.name || "Unknown"}
                                                </strong>
                                                <span>
                                                    {order.customer?.email || "—"}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            ₹{Number(order.totalAmount || 0).toFixed(2)}
                                        </td>

                                        <td>
                                            <span className={`order-status ${getStatusClass(order.paymentStatus)}`}>
                                                {order.paymentStatus || "Unknown"}
                                            </span>
                                        </td>

                                        <td>
                                            <span className={`order-status ${getStatusClass(order.orderStatus)}`}>
                                                {(order.orderStatus || "Unknown").replace(/_/g, " ")}
                                            </span>
                                        </td>

                                        <td>{formatDate(order.createdAt)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

        </div>
    );
}

export default PharmacistDashboard;
