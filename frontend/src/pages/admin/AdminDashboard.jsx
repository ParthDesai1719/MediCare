
import React, { useEffect, useState } from "react";
import {
    Users,
    Pill,
    ShoppingBag,
    FileClock,
    RefreshCw
} from "lucide-react";

import API from "../../services/api";
import "../../styles/admin/AdminDashboard.css";

function AdminDashboard() {
    const [stats, setStats] = useState({
        totalUsers: 0,
        totalMedicines: 0,
        totalOrders: 0,
        pendingPrescriptions: 0
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchDashboard = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/admin/dashboard");

            setStats(response.data.stats);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load dashboard statistics."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
    }, []);

    const dashboardCards = [
        {
            title: "Total Users",
            value: stats.totalUsers,
            icon: Users,
            description: "Registered accounts",
            color: "blue"
        },
        {
            title: "Total Medicines",
            value: stats.totalMedicines,
            icon: Pill,
            description: "Available medicines",
            color: "green"
        },
        {
            title: "Total Orders",
            value: stats.totalOrders,
            icon: ShoppingBag,
            description: "Orders placed",
            color: "orange"
        },
        {
            title: "Pending Prescriptions",
            value: stats.pendingPrescriptions,
            icon: FileClock,
            description: "Awaiting pharmacist review",
            color: "purple"
        }
    ];

    return (
        <div className="admin-dashboard">

            <div className="admin-dashboard-heading">
                <div>
                    <h1>Dashboard Overview</h1>
                    <p>Welcome to your MediCare administration dashboard.</p>
                </div>

                <button
                    className="admin-refresh-btn"
                    onClick={fetchDashboard}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    {loading ? "Loading..." : "Refresh"}
                </button>
            </div>

            {error && (
                <div className="admin-dashboard-error">
                    {error}
                </div>
            )}

            <div className="admin-stats-grid">
                {dashboardCards.map((card) => {
                    const Icon = card.icon;

                    return (
                        <div
                            className="admin-stat-card"
                            key={card.title}
                        >
                            <div className="admin-stat-top">
                                <div className={`admin-stat-icon ${card.color}`}>
                                    <Icon size={23} />
                                </div>
                            </div>

                            <h3>{card.title}</h3>

                            <div className="admin-stat-value">
                                {loading ? "..." : card.value ?? 0}
                            </div>

                            <p>{card.description}</p>
                        </div>
                    );
                })}
            </div>

            <div className="admin-dashboard-info">
                <div className="admin-info-icon">
                    <Pill size={24} />
                </div>

                <div>
                    <h3>Pharmacy Management</h3>
                    <p>
                        Manage your medicine catalogue, inventory batches,
                        customer accounts, orders and pharmacist accounts
                        using the administration menu.
                    </p>
                </div>
            </div>

        </div>
    );
}

export default AdminDashboard;
