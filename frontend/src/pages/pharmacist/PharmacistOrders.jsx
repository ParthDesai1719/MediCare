
import { useEffect, useMemo, useState } from "react";
import API from "../../services/api";
import "./PharmacistOrders.css";

function PharmacistOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [paymentFilter, setPaymentFilter] = useState("all");
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [updatingId, setUpdatingId] = useState(null);

    const fetchOrders = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/pharmacist/orders");

            setOrders(response.data.orders || []);

            // Keep the selected order synchronized with refreshed data
            setSelectedOrder((current) => {
                if (!current) return null;

                return (
                    response.data.orders?.find(
                        (order) => order._id === current._id
                    ) || null
                );
            });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to fetch orders."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const filteredOrders = useMemo(() => {
        return orders.filter((order) => {
            const searchValue = search.trim().toLowerCase();

            const matchesSearch =
                !searchValue ||
                order._id?.toLowerCase().includes(searchValue) ||
                order.customer?.name?.toLowerCase().includes(searchValue) ||
                order.customer?.email?.toLowerCase().includes(searchValue);

            const matchesStatus =
                statusFilter === "all" ||
                order.orderStatus === statusFilter;

            const matchesPayment =
                paymentFilter === "all" ||
                order.paymentStatus === paymentFilter;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesPayment
            );
        });
    }, [orders, search, statusFilter, paymentFilter]);

    const counts = useMemo(() => ({
        total: orders.length,
        processing: orders.filter(
            (order) => order.orderStatus === "processing"
        ).length,
        shipped: orders.filter(
            (order) => order.orderStatus === "shipped"
        ).length,
        delivered: orders.filter(
            (order) => order.orderStatus === "delivered"
        ).length,
        cancelled: orders.filter(
            (order) => order.orderStatus === "cancelled"
        ).length
    }), [orders]);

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

    const formatCurrency = (amount) => {
        return Number(amount || 0).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR"
        });
    };

    const getNextStatus = (status) => {
        if (status === "processing") return "shipped";
        if (status === "shipped") return "delivered";
        return null;
    };

    const handleStatusUpdate = async (order) => {
        const nextStatus = getNextStatus(order.orderStatus);

        if (!nextStatus) return;

        if (order.paymentStatus !== "paid") {
            alert("Only paid orders can be shipped or delivered.");
            return;
        }

        const confirmed = window.confirm(
            `Mark order #${order._id.slice(-6).toUpperCase()} as ${nextStatus}?`
        );

        if (!confirmed) return;

        try {
            setUpdatingId(order._id);

            await API.put(
                `/pharmacist/orders/${order._id}/status`,
                { status: nextStatus }
            );

            await fetchOrders();

            alert(`Order successfully marked as ${nextStatus}.`);

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to update order status."
            );
        } finally {
            setUpdatingId(null);
        }
    };

    const getStatusClass = (status) => {
        return (status || "unknown")
            .toLowerCase()
            .replace(/_/g, "-");
    };

    return (
        <div className="pharmacist-orders">

            {/* Heading */}
            <div className="orders-page-heading">
                <div>
                    <h1>Order Management</h1>
                    <p>
                        Manage customer orders and delivery progress.
                    </p>
                </div>

                <button
                    className="orders-refresh-btn"
                    onClick={fetchOrders}
                    disabled={loading}
                >
                    ↻ {loading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {/* Statistics */}
            <div className="orders-stats-grid">

                <div className="orders-stat-card">
                    <span>Total Orders</span>
                    <h2>{counts.total}</h2>
                </div>

                <div className="orders-stat-card processing-stat">
                    <span>Processing</span>
                    <h2>{counts.processing}</h2>
                </div>

                <div className="orders-stat-card shipped-stat">
                    <span>Shipped</span>
                    <h2>{counts.shipped}</h2>
                </div>

                <div className="orders-stat-card delivered-stat">
                    <span>Delivered</span>
                    <h2>{counts.delivered}</h2>
                </div>

                <div className="orders-stat-card cancelled-stat">
                    <span>Cancelled</span>
                    <h2>{counts.cancelled}</h2>
                </div>

            </div>

            {/* Filters */}
            <div className="orders-filter-panel">

                <div className="orders-search">
                    <span>⌕</span>

                    <input
                        type="text"
                        placeholder="Search order ID, customer or email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                >
                    <option value="all">All Order Statuses</option>
                    <option value="pending_payment">Pending Payment</option>
                    <option value="pending_verification">Pending Verification</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                </select>

                <select
                    value={paymentFilter}
                    onChange={(e) => setPaymentFilter(e.target.value)}
                >
                    <option value="all">All Payment Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                </select>

            </div>

            {error && (
                <div className="orders-error">
                    {error}
                    <button onClick={fetchOrders}>Try Again</button>
                </div>
            )}

            {/* Orders Table */}
            <div className="orders-table-card">

                <div className="orders-table-heading">
                    <div>
                        <h2>All Orders</h2>
                        <p>
                            Showing {filteredOrders.length} of {orders.length} orders
                        </p>
                    </div>
                </div>

                {loading ? (
                    <div className="orders-message">
                        Loading orders...
                    </div>
                ) : filteredOrders.length === 0 ? (
                    <div className="orders-empty">
                        <h3>No Orders Found</h3>
                        <p>
                            Try changing your search or filter settings.
                        </p>
                    </div>
                ) : (
                    <div className="orders-table-wrapper">

                        <table className="pharmacist-orders-table">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Customer</th>
                                    <th>Amount</th>
                                    <th>Payment</th>
                                    <th>Order Status</th>
                                    <th>Date</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredOrders.map((order) => {
                                    const nextStatus = getNextStatus(
                                        order.orderStatus
                                    );

                                    const canUpdate =
                                        nextStatus &&
                                        order.paymentStatus === "paid";

                                    return (
                                        <tr key={order._id}>

                                            <td>
                                                <strong>
                                                    #{order._id.slice(-6).toUpperCase()}
                                                </strong>
                                            </td>

                                            <td>
                                                <div className="orders-customer">
                                                    <strong>
                                                        {order.customer?.name || "Unknown"}
                                                    </strong>
                                                    <span>
                                                        {order.customer?.email || "—"}
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                {formatCurrency(order.totalAmount)}
                                            </td>

                                            <td>
                                                <span className={`order-badge ${getStatusClass(order.paymentStatus)}`}>
                                                    {order.paymentStatus}
                                                </span>
                                            </td>

                                            <td>
                                                <span className={`order-badge ${getStatusClass(order.orderStatus)}`}>
                                                    {(order.orderStatus || "").replace(/_/g, " ")}
                                                </span>
                                            </td>

                                            <td>
                                                {formatDate(order.createdAt)}
                                            </td>

                                            <td>
                                                <div className="orders-row-actions">

                                                    <button
                                                        className="order-details-btn"
                                                        onClick={() => setSelectedOrder(order)}
                                                    >
                                                        Details
                                                    </button>

                                                    {canUpdate && (
                                                        <button
                                                            className="order-update-btn"
                                                            disabled={updatingId === order._id}
                                                            onClick={() =>
                                                                handleStatusUpdate(order)
                                                            }
                                                        >
                                                            {updatingId === order._id
                                                                ? "Updating..."
                                                                : `Mark ${nextStatus}`}
                                                        </button>
                                                    )}

                                                </div>
                                            </td>

                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>

                    </div>
                )}

            </div>

            {/* Order Details Modal */}
            {selectedOrder && (
                <div
                    className="order-modal-overlay"
                    onClick={() => setSelectedOrder(null)}
                >
                    <div
                        className="order-details-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="order-modal-header">
                            <div>
                                <span>ORDER DETAILS</span>
                                <h2>
                                    #{selectedOrder._id.slice(-6).toUpperCase()}
                                </h2>
                            </div>

                            <button
                                onClick={() => setSelectedOrder(null)}
                                aria-label="Close order details"
                            >
                                ×
                            </button>
                        </div>

                        {/* Customer */}
                        <section className="order-modal-section">
                            <h3>Customer Information</h3>

                            <p>
                                <strong>Name:</strong>{" "}
                                {selectedOrder.customer?.name || "Unknown"}
                            </p>

                            <p>
                                <strong>Email:</strong>{" "}
                                {selectedOrder.customer?.email || "—"}
                            </p>
                        </section>

                        {/* Address */}
                        <section className="order-modal-section">
                            <h3>Delivery Address</h3>

                            <p>
                                {selectedOrder.deliveryAddress?.addressLine}
                            </p>

                            <p>
                                {selectedOrder.deliveryAddress?.city},{" "}
                                {selectedOrder.deliveryAddress?.state} -{" "}
                                {selectedOrder.deliveryAddress?.pincode}
                            </p>

                            <p>
                                <strong>Phone:</strong>{" "}
                                {selectedOrder.deliveryAddress?.phone || "—"}
                            </p>
                        </section>

                        {/* Medicines */}
                        <section className="order-modal-section">
                            <h3>Ordered Medicines</h3>

                            <div className="order-items-list">

                                {selectedOrder.items?.map((item, index) => (
                                    <div
                                        className="order-item"
                                        key={item._id || index}
                                    >
                                        <div>
                                            <strong>
                                                {item.medicine?.name || "Medicine unavailable"}
                                            </strong>

                                            <span>
                                                Quantity: {item.quantity}
                                            </span>

                                            <span>
                                                Unit price: {formatCurrency(item.price)}
                                            </span>
                                        </div>

                                        <strong>
                                            {formatCurrency(item.price * item.quantity)}
                                        </strong>

                                        {item.batchAllocations?.length > 0 && (
                                            <div className="batch-allocation">
                                                <strong>FEFO Batch Allocations</strong>

                                                {item.batchAllocations.map(
                                                    (batch, batchIndex) => (
                                                        <span key={batch._id || batchIndex}>
                                                            Batch: {batch.batchNumber}
                                                            {" — "}
                                                            Quantity: {batch.quantity}
                                                        </span>
                                                    )
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}

                            </div>

                            <div className="order-total">
                                <span>Total Amount</span>
                                <strong>
                                    {formatCurrency(selectedOrder.totalAmount)}
                                </strong>
                            </div>
                        </section>

                        {/* Prescription */}
                        {selectedOrder.prescription?.status !== "not_required" && (
                            <section className="order-modal-section">
                                <h3>Prescription Information</h3>

                                <p>
                                    <strong>Status:</strong>{" "}
                                    {selectedOrder.prescription?.status}
                                </p>

                                {selectedOrder.prescription?.rejectionReason && (
                                    <p>
                                        <strong>Rejection reason:</strong>{" "}
                                        {selectedOrder.prescription.rejectionReason}
                                    </p>
                                )}
                            </section>
                        )}

                        {/* Payment and Order Status */}
                        <section className="order-modal-section">
                            <h3>Order Information</h3>

                            <p>
                                <strong>Payment:</strong>{" "}
                                {selectedOrder.paymentStatus}
                            </p>

                            <p>
                                <strong>Order status:</strong>{" "}
                                {selectedOrder.orderStatus?.replace(/_/g, " ")}
                            </p>

                            <p>
                                <strong>Placed on:</strong>{" "}
                                {formatDate(selectedOrder.createdAt)}
                            </p>
                        </section>

                        {/* Modal Footer */}
                        <div className="order-modal-footer">
                            {getNextStatus(selectedOrder.orderStatus) &&
                                selectedOrder.paymentStatus === "paid" && (
                                    <button
                                        className="order-modal-update-btn"
                                        disabled={updatingId === selectedOrder._id}
                                        onClick={async () => {
                                            await handleStatusUpdate(selectedOrder);
                                        }}
                                    >
                                        Mark as {getNextStatus(selectedOrder.orderStatus)}
                                    </button>
                                )}

                            <button
                                className="order-modal-close-btn"
                                onClick={() => setSelectedOrder(null)}
                            >
                                Close
                            </button>
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
}

export default PharmacistOrders;
