
import React from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Medicines from "./pages/Medicines";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import CustomerDashboard from "./pages/CustomerDashboard";
import OrderHistory from "./pages/OrderHistory";
import OrderDetails from "./pages/OrderDetails";

// Pharmacist components
import PharmacistLayout from "./components/pharmacist/PharmacistLayout";
import PharmacistDashboard from "./pages/pharmacist/PharmacistDashboard";
import PharmacistPrescriptions from "./pages/pharmacist/PharmacistPrescriptions";
import PharmacistOrders from "./pages/pharmacist/PharmacistOrders";

// Admin components
import AdminLayout from "./components/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminMedicines from "./pages/admin/AdminMedicines";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminInventory from "./pages/admin/AdminInventory";
import AdminPharmacists from "./pages/admin/AdminPharmacists";

import "./styles/App.css";

// Customer protected route
function CustomerRoute({ children }) {
    const location = useLocation();
    const token = localStorage.getItem("token");

    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }

    if (!token || !user) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    if (user.role !== "customer") {
        return <Navigate to="/" replace />;
    }

    return children;
}

// Pharmacist protected route
function PharmacistRoute({ children }) {
    const location = useLocation();
    const token = localStorage.getItem("token");

    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }

    if (!token || !user) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    if (user.role !== "pharmacist") {
        return <Navigate to="/" replace />;
    }

    return children;
}

// Admin protected route
function AdminRoute({ children }) {
    const location = useLocation();
    const token = localStorage.getItem("token");

    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }

    if (!token || !user) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    if (user.role !== "admin") {
        return <Navigate to="/" replace />;
    }

    return children;
}

// Main application
function App() {
    return (
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/medicines" element={<Medicines />} />

            {/* Customer routes */}
            <Route
                path="/customer-dashboard"
                element={<CustomerRoute><CustomerDashboard /></CustomerRoute>}
            />

            <Route
                path="/cart"
                element={<CustomerRoute><Cart /></CustomerRoute>}
            />

            <Route
                path="/checkout"
                element={<CustomerRoute><Checkout /></CustomerRoute>}
            />

            <Route
                path="/my-orders"
                element={<CustomerRoute><OrderHistory /></CustomerRoute>}
            />

            <Route
                path="/my-orders/:id"
                element={<CustomerRoute><OrderDetails /></CustomerRoute>}
            />

            {/* Pharmacist routes */}
            <Route
                path="/pharmacist"
                element={
                    <PharmacistRoute>
                        <PharmacistLayout />
                    </PharmacistRoute>
                }
            >
                <Route
                    index
                    element={<Navigate to="/pharmacist/dashboard" replace />}
                />
                <Route path="dashboard" element={<PharmacistDashboard />} />
                <Route path="prescriptions" element={<PharmacistPrescriptions />} />
                <Route path="orders" element={<PharmacistOrders />} />
            </Route>

            {/* Admin routes */}
            <Route
                path="/admin"
                element={
                    <AdminRoute>
                        <AdminLayout />
                    </AdminRoute>
                }
            >
                <Route
                    index
                    element={<Navigate to="/admin/dashboard" replace />}
                />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="medicines" element={<AdminMedicines />} />
                <Route path="inventory" element={<AdminInventory />} />
                <Route path="orders" element={<AdminOrders />} />
                <Route path="pharmacists" element={<AdminPharmacists />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default App;
