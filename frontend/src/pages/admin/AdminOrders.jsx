
import React, { useEffect, useMemo, useState } from "react";
import {
    Search,
    RefreshCw,
    Eye,
    X,
    Package,
    Truck,
    CheckCircle,
    XCircle,
    Clock,
    CreditCard,
    UserRound,
    MapPin,
    CalendarDays,
    Pill,
    AlertCircle
} from "lucide-react";

import API from "../../services/api";
import "../../styles/admin/AdminOrders.css";

function AdminOrders() {
    const [orders, setOrders] = useState([]);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");

    const [selectedOrder, setSelectedOrder] = useState(null);

    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Fetch all orders
    const fetchOrders = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/admin/orders");

            setOrders(response.data.orders || []);
        } catch (err) {
            console.error("Admin orders fetch error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load orders."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    // Format date
    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    // Format currency
    const formatPrice = (price) => {
        return `₹${Number(price || 0).toFixed(2)}`;
    };

    // Get order status styling
    const getOrderStatus = (status) => {
        const statuses = {
            pending_payment: {
                label: "Pending Payment",
                className: "pending"
            },
            pending_verification: {
                label: "Pending Verification",
                className: "warning"
            },
            processing: {
                label: "Processing",
                className: "processing"
            },
            shipped: {
                label: "Shipped",
                className: "shipped"
            },
            delivered: {
                label: "Delivered",
                className: "delivered"
            },
            cancelled: {
                label: "Cancelled",
                className: "cancelled"
            }
        };

        return statuses[status] || {
            label: status || "Unknown",
            className: "pending"
        };
    };

    // Get payment status styling
    const getPaymentStatus = (status) => {
        const statuses = {
            paid: {
                label: "Paid",
                className: "paid"
            },
            pending: {
                label: "Pending",
                className: "payment-pending"
            },
            failed: {
                label: "Failed",
                className: "failed"
            },
            refunded: {
                label: "Refunded",
                className: "refunded"
            }
        };

        return statuses[status] || {
            label: status || "Unknown",
            className: "payment-pending"
        };
    };

    // Update order status
    const handleStatusUpdate = async (order, orderStatus) => {
        const actionLabels = {
            shipped: "mark this order as shipped",
            delivered: "mark this order as delivered",
            cancelled: "cancel this order"
        };

        const confirmed = window.confirm(
            `Are you sure you want to ${actionLabels[orderStatus]}?`
        );

        if (!confirmed) return;

        try {
            setUpdatingId(order._id);
            setError("");
            setSuccess("");

            await API.put(
                `/admin/orders/${order._id}/status`,
                { orderStatus }
            );

            setSuccess("Order status updated successfully.");

            await fetchOrders();

            // Refresh the selected order details
            setSelectedOrder((current) =>
                current?._id === order._id
                    ? { ...current, orderStatus }
                    : current
            );

        } catch (err) {
            console.error("Order status update error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update order status."
            );
        } finally {
            setUpdatingId(null);
        }
    };

    // Filter orders
    const filteredOrders = useMemo(() => {
        return orders.filter((order) => {
            const customerName =
                order.customer?.name || "";

            const customerEmail =
                order.customer?.email || "";

            const orderId =
                order._id || "";

            const matchesSearch =
                `${customerName} ${customerEmail} ${orderId}`
                    .toLowerCase()
                    .includes(search.toLowerCase());

            const matchesFilter =
                filter === "all" ||
                order.orderStatus === filter;

            return matchesSearch && matchesFilter;
        });
    }, [orders, search, filter]);

    // Dashboard statistics
    const totalOrders = orders.length;

    const pendingOrders = orders.filter((order) =>
        ["pending_payment", "pending_verification"].includes(
            order.orderStatus
        )
    ).length;

    const processingOrders = orders.filter(
        (order) => order.orderStatus === "processing"
    ).length;

    const deliveredOrders = orders.filter(
        (order) => order.orderStatus === "delivered"
    ).length;

    // Open order details
    const openOrderDetails = (order) => {
        setSelectedOrder(order);
    };

    const closeOrderDetails = () => {
        setSelectedOrder(null);
    };

    return (
        <div className="admin-orders">

            {/* Page Heading */}
            <div className="admin-orders-heading">
                <div>
                    <h1>Order Management</h1>
                    <p>
                        Monitor customer orders and manage their delivery status.
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-orders-refresh"
                    onClick={fetchOrders}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            {/* Notifications */}
            {success && (
                <div className="admin-orders-success">
                    <CheckCircle size={17} />
                    {success}
                </div>
            )}

            {error && (
                <div className="admin-orders-error">
                    <AlertCircle size={17} />
                    {error}
                </div>
            )}

            {/* Statistics */}
            <div className="admin-orders-stats">

                <div className="admin-orders-stat-card">
                    <div className="admin-order-stat-icon total">
                        <Package size={22} />
                    </div>
                    <div>
                        <span>Total Orders</span>
                        <strong>{totalOrders}</strong>
                    </div>
                </div>

                <div className="admin-orders-stat-card">
                    <div className="admin-order-stat-icon pending">
                        <Clock size={22} />
                    </div>
                    <div>
                        <span>Pending Orders</span>
                        <strong>{pendingOrders}</strong>
                    </div>
                </div>

                <div className="admin-orders-stat-card">
                    <div className="admin-order-stat-icon processing">
                        <Truck size={22} />
                    </div>
                    <div>
                        <span>Processing</span>
                        <strong>{processingOrders}</strong>
                    </div>
                </div>

                <div className="admin-orders-stat-card">
                    <div className="admin-order-stat-icon delivered">
                        <CheckCircle size={22} />
                    </div>
                    <div>
                        <span>Delivered</span>
                        <strong>{deliveredOrders}</strong>
                    </div>
                </div>

            </div>

            {/* Orders Table Card */}
            <div className="admin-orders-table-card">

                <div className="admin-orders-table-heading">
                    <div>
                        <h2>All Orders</h2>
                        <p>
                            View customer orders and update their status.
                        </p>
                    </div>
                </div>

                {/* Search and Filter */}
                <div className="admin-orders-toolbar">

                    <div className="admin-orders-search">
                        <Search size={18} />

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search customer, email or order ID..."
                        />
                    </div>

                    <select
                        className="admin-orders-filter"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    >
                        <option value="all">All Orders</option>
                        <option value="pending_payment">Pending Payment</option>
                        <option value="pending_verification">Pending Verification</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                    </select>

                </div>

                {/* Orders Table */}
                <div className="admin-orders-table-wrapper">

                    <table className="admin-orders-table">

                        <thead>
                            <tr>
                                <th>Order ID</th>
                                <th>Customer</th>
                                <th>Date</th>
                                <th>Amount</th>
                                <th>Payment</th>
                                <th>Order Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="admin-orders-empty">
                                        Loading orders...
                                    </td>
                                </tr>
                            ) : filteredOrders.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="admin-orders-empty">
                                        No orders found.
                                    </td>
                                </tr>
                            ) : (
                                filteredOrders.map((order) => {
                                    const orderStatus = getOrderStatus(
                                        order.orderStatus
                                    );

                                    const paymentStatus = getPaymentStatus(
                                        order.paymentStatus
                                    );

                                    return (
                                        <tr key={order._id}>

                                            <td>
                                                <strong className="admin-order-id">
                                                    #{order._id.slice(-8).toUpperCase()}
                                                </strong>
                                            </td>

                                            <td>
                                                <div className="admin-order-customer">
                                                    <strong>
                                                        {order.customer?.name || "Unknown Customer"}
                                                    </strong>
                                                    <span>
                                                        {order.customer?.email || "—"}
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                {formatDate(order.createdAt)}
                                            </td>

                                            <td>
                                                <strong className="admin-order-amount">
                                                    {formatPrice(order.totalAmount)}
                                                </strong>
                                            </td>

                                            <td>
                                                <span
                                                    className={`admin-payment-status ${paymentStatus.className}`}
                                                >
                                                    {paymentStatus.label}
                                                </span>
                                            </td>

                                            <td>
                                                <span
                                                    className={`admin-order-status ${orderStatus.className}`}
                                                >
                                                    {orderStatus.label}
                                                </span>
                                            </td>

                                            <td>
                                                <button
                                                    type="button"
                                                    className="admin-order-view-btn"
                                                    onClick={() =>
                                                        openOrderDetails(order)
                                                    }
                                                >
                                                    <Eye size={15} />
                                                    View
                                                </button>
                                            </td>

                                        </tr>
                                    );
                                })
                            )}

                        </tbody>

                    </table>
                </div>

                <div className="admin-orders-table-footer">
                    Showing {filteredOrders.length} of {orders.length} orders
                </div>

            </div>

            {/* Order Details Modal */}
            {selectedOrder && (
                <div
                    className="admin-order-modal-overlay"
                    onClick={closeOrderDetails}
                >
                    <div
                        className="admin-order-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="admin-order-modal-heading">
                            <div>
                                <h2>Order Details</h2>
                                <p>
                                    Order #
                                    {selectedOrder._id.slice(-8).toUpperCase()}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeOrderDetails}
                                className="admin-order-modal-close"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Status Overview */}
                        <div className="admin-order-modal-statuses">

                            <div>
                                <span>Order Status</span>
                                <strong
                                    className={`admin-order-status ${
                                        getOrderStatus(
                                            selectedOrder.orderStatus
                                        ).className
                                    }`}
                                >
                                    {getOrderStatus(
                                        selectedOrder.orderStatus
                                    ).label}
                                </strong>
                            </div>

                            <div>
                                <span>Payment Status</span>
                                <strong
                                    className={`admin-payment-status ${
                                        getPaymentStatus(
                                            selectedOrder.paymentStatus
                                        ).className
                                    }`}
                                >
                                    {getPaymentStatus(
                                        selectedOrder.paymentStatus
                                    ).label}
                                </strong>
                            </div>

                        </div>

                        {/* Customer Information */}
                        <div className="admin-order-detail-section">

                            <h3>
                                <UserRound size={17} />
                                Customer Information
                            </h3>

                            <div className="admin-order-detail-grid">
                                <div>
                                    <span>Name</span>
                                    <strong>
                                        {selectedOrder.customer?.name || "—"}
                                    </strong>
                                </div>

                                <div>
                                    <span>Email</span>
                                    <strong>
                                        {selectedOrder.customer?.email || "—"}
                                    </strong>
                                </div>

                                <div>
                                    <span>Order Date</span>
                                    <strong>
                                        {formatDate(selectedOrder.createdAt)}
                                    </strong>
                                </div>

                                <div>
                                    <span>Order ID</span>
                                    <strong>
                                        {selectedOrder._id}
                                    </strong>
                                </div>
                            </div>

                        </div>

                        {/* Delivery Address */}
                        <div className="admin-order-detail-section">

                            <h3>
                                <MapPin size={17} />
                                Delivery Address
                            </h3>

                            {selectedOrder.deliveryAddress ? (
                                <div className="admin-order-address">
                                    {selectedOrder.deliveryAddress.name && (
                                        <strong>
                                            {selectedOrder.deliveryAddress.name}
                                        </strong>
                                    )}

                                    <p>
                                        {[
                                            selectedOrder.deliveryAddress.addressLine,
                                            selectedOrder.deliveryAddress.address,
                                            selectedOrder.deliveryAddress.city,
                                            selectedOrder.deliveryAddress.state,
                                            selectedOrder.deliveryAddress.postalCode,
                                            selectedOrder.deliveryAddress.pincode
                                        ].filter(Boolean).join(", ") || "Address details unavailable"}
                                    </p>

                                    {selectedOrder.deliveryAddress.phone && (
                                        <span>
                                            Phone: {selectedOrder.deliveryAddress.phone}
                                        </span>
                                    )}
                                </div>
                            ) : (
                                <p className="admin-order-muted">
                                    Delivery address unavailable.
                                </p>
                            )}

                        </div>

                        {/* Ordered Medicines */}
                        <div className="admin-order-detail-section">

                            <h3>
                                <Pill size={17} />
                                Ordered Medicines
                            </h3>

                            <div className="admin-order-items">

                                {(selectedOrder.items || []).map((item, index) => (
                                    <div
                                        className="admin-order-item"
                                        key={item._id || index}
                                    >
                                        <div>
                                            <strong>
                                                {item.medicine?.name || "Medicine"}
                                            </strong>

                                            <span>
                                                Quantity: {item.quantity}
                                            </span>
                                        </div>

                                        <strong>
                                            {formatPrice(
                                                Number(item.price || 0) *
                                                Number(item.quantity || 0)
                                            )}
                                        </strong>
                                    </div>
                                ))}

                            </div>

                        </div>

                        {/* Prescription */}
                        {selectedOrder.prescription && (
                            <div className="admin-order-detail-section">

                                <h3>
                                    <CalendarDays size={17} />
                                    Prescription Information
                                </h3>

                                <div className="admin-order-detail-grid">
                                    <div>
                                        <span>Prescription Status</span>
                                        <strong>
                                            {selectedOrder.prescription.status || "—"}
                                        </strong>
                                    </div>

                                    {selectedOrder.prescription.rejectionReason && (
                                        <div>
                                            <span>Rejection Reason</span>
                                            <strong>
                                                {selectedOrder.prescription.rejectionReason}
                                            </strong>
                                        </div>
                                    )}
                                </div>

                            </div>
                        )}

                        {/* Payment and Total */}
                        <div className="admin-order-total-section">
                            <div>
                                <span>Payment Method</span>
                                <strong>
                                    {selectedOrder.paymentMethod || "Razorpay / Not specified"}
                                </strong>
                            </div>

                            <div className="admin-order-total">
                                <span>Order Total</span>
                                <strong>
                                    {formatPrice(selectedOrder.totalAmount)}
                                </strong>
                            </div>
                        </div>

                        {/* Status Actions */}
                        <div className="admin-order-modal-actions">

                            {selectedOrder.orderStatus === "processing" &&
                                selectedOrder.paymentStatus === "paid" && (
                                    <button
                                        type="button"
                                        className="admin-order-ship-btn"
                                        disabled={updatingId === selectedOrder._id}
                                        onClick={() =>
                                            handleStatusUpdate(
                                                selectedOrder,
                                                "shipped"
                                            )
                                        }
                                    >
                                        <Truck size={16} />
                                        Mark as Shipped
                                    </button>
                                )}

                            {selectedOrder.orderStatus === "shipped" &&
                                selectedOrder.paymentStatus === "paid" && (
                                    <button
                                        type="button"
                                        className="admin-order-deliver-btn"
                                        disabled={updatingId === selectedOrder._id}
                                        onClick={() =>
                                            handleStatusUpdate(
                                                selectedOrder,
                                                "delivered"
                                            )
                                        }
                                    >
                                        <CheckCircle size={16} />
                                        Mark as Delivered
                                    </button>
                                )}

                            {!["delivered", "cancelled"].includes(
                                selectedOrder.orderStatus
                            ) && (
                                <button
                                    type="button"
                                    className="admin-order-cancel-btn"
                                    disabled={updatingId === selectedOrder._id}
                                    onClick={() =>
                                        handleStatusUpdate(
                                            selectedOrder,
                                            "cancelled"
                                        )
                                    }
                                >
                                    <XCircle size={16} />
                                    Cancel Order
                                </button>
                            )}

                        </div>

                        <p className="admin-order-modal-note">
                            Shipping and delivery require successful payment.
                            Cancellation and stock restoration follow backend rules.
                            Refunds for paid orders are not initiated automatically.
                        </p>

                    </div>
                </div>
            )}

        </div>
    );
}

export default AdminOrders;
