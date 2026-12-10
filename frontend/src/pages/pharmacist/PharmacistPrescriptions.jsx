
import { useEffect, useState } from "react";
import API from "../../services/api";
import "./PharmacistPrescriptions.css";

function PharmacistPrescriptions() {
    const [prescriptions, setPrescriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [rejectionReason, setRejectionReason] = useState("");
    const [reviewingId, setReviewingId] = useState(null);
    const [viewingId, setViewingId] = useState(null);

    const fetchPrescriptions = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get(
                "/pharmacist/pending-prescriptions"
            );

            setPrescriptions(response.data.orders || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load pending prescriptions."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPrescriptions();
    }, []);

    const handleViewPrescription = async (orderId) => {
        try {
            setViewingId(orderId);

            const response = await API.get(
                `/pharmacist/view-prescription/${orderId}`,
                { responseType: "blob" }
            );

            const contentType =
                response.headers["content-type"] ||
                "application/octet-stream";

            const fileUrl = URL.createObjectURL(
                new Blob([response.data], { type: contentType })
            );

            const link = document.createElement("a");
            link.href = fileUrl;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.click();

            setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to open prescription."
            );
        } finally {
            setViewingId(null);
        }
    };

    const handleReview = async (orderId, status) => {
        if (
            status === "rejected" &&
            !rejectionReason.trim()
        ) {
            alert("Please provide a rejection reason.");
            return;
        }

        const confirmed = window.confirm(
            status === "approved"
                ? "Are you sure you want to approve this prescription?"
                : "Are you sure you want to reject this prescription?"
        );

        if (!confirmed) return;

        try {
            setReviewingId(orderId);

            await API.put(
                `/pharmacist/review-prescription/${orderId}`,
                {
                    status,
                    rejectionReason:
                        status === "rejected"
                            ? rejectionReason.trim()
                            : undefined
                }
            );

            alert(
                status === "approved"
                    ? "Prescription approved successfully."
                    : "Prescription rejected successfully."
            );

            setSelectedPrescription(null);
            setRejectionReason("");

            await fetchPrescriptions();

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to review prescription."
            );
        } finally {
            setReviewingId(null);
        }
    };

    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    return (
        <div className="pharmacist-prescriptions">

            <div className="prescriptions-heading">
                <div>
                    <h1>Prescription Requests</h1>
                    <p>
                        Review and verify customer prescriptions.
                    </p>
                </div>

                <button
                    className="prescriptions-refresh-btn"
                    onClick={fetchPrescriptions}
                    disabled={loading}
                >
                    ↻ {loading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            <div className="prescriptions-summary">
                <div>
                    <span>Pending Verification</span>
                    <h2>{prescriptions.length}</h2>
                </div>

                <div className="prescriptions-summary-icon">
                    📋
                </div>
            </div>

            {error && (
                <div className="prescriptions-error">
                    <span>{error}</span>

                    <button onClick={fetchPrescriptions}>
                        Try Again
                    </button>
                </div>
            )}

            {loading ? (
                <div className="prescriptions-message">
                    Loading prescription requests...
                </div>
            ) : prescriptions.length === 0 ? (

                <div className="prescriptions-empty">
                    <div className="prescriptions-empty-icon">
                        ✓
                    </div>

                    <h3>No Pending Prescriptions</h3>

                    <p>
                        All prescription requests have been reviewed.
                    </p>
                </div>

            ) : (

                <div className="prescriptions-list">

                    {prescriptions.map((order) => (
                        <div
                            className="prescription-card"
                            key={order._id}
                        >

                            <div className="prescription-card-header">
                                <div className="prescription-order-info">
                                    <strong>
                                        Order #{order._id.slice(-6).toUpperCase()}
                                    </strong>

                                    <span className="prescription-pending-badge">
                                        Pending
                                    </span>
                                </div>

                                <span className="prescription-date">
                                    {formatDate(order.createdAt)}
                                </span>
                            </div>

                            <div className="prescription-customer">
                                <strong>
                                    {order.customer?.name || "Unknown Customer"}
                                </strong>

                                <span>
                                    {order.customer?.email || "No email available"}
                                </span>
                            </div>

                            <div className="prescription-details">

                                <div>
                                    <span>Order Amount</span>
                                    <strong>
                                        ₹{Number(order.totalAmount || 0).toFixed(2)}
                                    </strong>
                                </div>

                                <div>
                                    <span>Payment</span>
                                    <strong>
                                        {order.paymentStatus || "Unknown"}
                                    </strong>
                                </div>

                                <div>
                                    <span>Medicines</span>
                                    <strong>
                                        {order.items?.length || 0} items
                                    </strong>
                                </div>

                            </div>

                            <div className="prescription-actions">

                                <button
                                    className="prescription-view-btn"
                                    disabled={viewingId === order._id}
                                    onClick={() =>
                                        handleViewPrescription(order._id)
                                    }
                                >
                                    {viewingId === order._id
                                        ? "Opening..."
                                        : "View Prescription"}
                                </button>

                                <button
                                    className="prescription-approve-btn"
                                    disabled={reviewingId === order._id}
                                    onClick={() =>
                                        handleReview(order._id, "approved")
                                    }
                                >
                                    {reviewingId === order._id
                                        ? "Processing..."
                                        : "Approve"}
                                </button>

                                <button
                                    className="prescription-reject-btn"
                                    disabled={reviewingId === order._id}
                                    onClick={() => {
                                        setSelectedPrescription(order._id);
                                        setRejectionReason("");
                                    }}
                                >
                                    Reject
                                </button>

                            </div>

                            {selectedPrescription === order._id && (
                                <div className="prescription-reject-panel">

                                    <label>
                                        Reason for rejection
                                    </label>

                                    <textarea
                                        value={rejectionReason}
                                        onChange={(e) =>
                                            setRejectionReason(e.target.value)
                                        }
                                        placeholder="Explain why this prescription is being rejected..."
                                        rows={3}
                                    />

                                    <div className="prescription-reject-actions">

                                        <button
                                            className="prescription-cancel-btn"
                                            onClick={() => {
                                                setSelectedPrescription(null);
                                                setRejectionReason("");
                                            }}
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            className="prescription-reject-btn"
                                            disabled={reviewingId === order._id}
                                            onClick={() =>
                                                handleReview(order._id, "rejected")
                                            }
                                        >
                                            Confirm Rejection
                                        </button>

                                    </div>
                                </div>
                            )}

                        </div>
                    ))}

                </div>
            )}

        </div>
    );
}

export default PharmacistPrescriptions;
