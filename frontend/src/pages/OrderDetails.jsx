
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    HeartPulse,
    ArrowLeft,
    Package,
    CalendarDays,
    MapPin,
    CreditCard,
    FileText,
    Truck,
    CheckCircle,
    Clock,
    XCircle,
    RefreshCw,
    AlertCircle
} from "lucide-react";

import API from "../services/api";
import "../styles/OrderDetails.css";

// Load Razorpay Checkout script
const loadRazorpayScript = () => {
    return new Promise((resolve) => {
        if (window.Razorpay) {
            resolve(true);
            return;
        }

        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";

        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);

        document.body.appendChild(script);
    });
};

function OrderDetails() {
    const { id } = useParams();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [paymentError, setPaymentError] = useState("");
    const [paymentLoading, setPaymentLoading] = useState(false);

    // Fetch individual order
    const fetchOrder = async () => {
        try {
            const response = await API.get(`/orders/my-orders/${id}`);

            setOrder(response.data.order);
            setError("");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load order details. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    // Initial order fetch
    useEffect(() => {
        fetchOrder();
    }, [id]);

    // Automatically refresh while prescription verification is pending
    useEffect(() => {
        const needsPolling =
            order?.prescription?.status === "pending" ||
            order?.orderStatus === "pending_verification";

        if (!needsPolling) return;

        let isActive = true;

        const intervalId = setInterval(async () => {
            try {
                const response = await API.get(`/orders/my-orders/${id}`);

                if (isActive && response.data.order) {
                    setOrder(response.data.order);
                    setError("");
                }
            } catch (err) {
                if (isActive) {
                    console.error(
                        "Unable to refresh order status:",
                        err.response?.data?.message || err.message
                    );
                }
            }
        }, 5000);

        return () => {
            isActive = false;
            clearInterval(intervalId);
        };
    }, [id, order?.prescription?.status, order?.orderStatus]);

    // Record failed or cancelled payment
    const recordFailedPayment = async (
        orderId,
        razorpayOrderId,
        reason
    ) => {
        try {
            const response = await API.post("/payments/failed", {
                orderId,
                razorpayOrderId,
                reason
            });

            if (response.data.order) {
                setOrder(response.data.order);
            }
        } catch (err) {
            console.error(
                "Unable to record failed payment:",
                err.response?.data?.message || err.message
            );
        }
    };

    // Start or retry payment for the existing MediCare order
    const handlePayment = async () => {
        if (!order?._id || paymentLoading) return;

        setPaymentError("");
        setPaymentLoading(true);

        try {
            const prescriptionStatus = order.prescription?.status;

            const paymentAllowed =
                prescriptionStatus === "not_required" ||
                prescriptionStatus === "approved";

            if (!paymentAllowed) {
                throw new Error(
                    "Payment is available only after prescription approval."
                );
            }

            if (order.paymentStatus === "paid") {
                throw new Error("This order has already been paid.");
            }

            if (order.orderStatus === "cancelled") {
                throw new Error(
                    "Payment is unavailable for a cancelled order."
                );
            }

            // Load Razorpay Checkout
            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {
                throw new Error(
                    "Unable to load Razorpay. Please check your internet connection."
                );
            }

            // Create Razorpay order for the existing MediCare order
            const response = await API.post("/payments/create-order", {
                orderId: order._id
            });

            const {
                razorpayOrderId,
                amount,
                currency,
                key
            } = response.data;

            if (!razorpayOrderId || !key) {
                throw new Error("Unable to initialize payment.");
            }

            let paymentResponseReceived = false;
            let failureRecorded = false;

            const recordFailureOnce = async (reason) => {
                if (failureRecorded || paymentResponseReceived) return;

                failureRecorded = true;

                await recordFailedPayment(
                    order._id,
                    razorpayOrderId,
                    reason
                );
            };

            const options = {
                key,
                amount,
                currency,
                name: "MediCare",
                description: "Medicine Order Payment",
                order_id: razorpayOrderId,

                prefill: {
                    name: order.customer?.name || "",
                    email: order.customer?.email || "",
                    contact: order.deliveryAddress?.phone || ""
                },

                notes: {
                    medicareOrderId: order._id
                },

                theme: {
                    color: "#064e3b"
                },

                // Verify payment on the backend
                handler: async (paymentResponse) => {
                    paymentResponseReceived = true;
                    setPaymentLoading(true);
                    setPaymentError("");

                    try {
                        const verificationResponse = await API.post(
                            "/payments/verify",
                            {
                                orderId: order._id,
                                razorpay_order_id:
                                    paymentResponse.razorpay_order_id,
                                razorpay_payment_id:
                                    paymentResponse.razorpay_payment_id,
                                razorpay_signature:
                                    paymentResponse.razorpay_signature
                            }
                        );

                        if (verificationResponse.data.order) {
                            setOrder(verificationResponse.data.order);
                        } else {
                            await fetchOrder();
                        }

                        setPaymentError("");
                    } catch (err) {
                        console.error(
                            "Payment verification error:",
                            err.response?.data?.message || err.message
                        );

                        setPaymentError(
                            err.response?.data?.message ||
                            "Payment was submitted but could not be verified. Please contact support before attempting another payment."
                        );

                        // Refresh order in case payment was already captured
                        await fetchOrder();
                    } finally {
                        setPaymentLoading(false);
                    }
                },

                modal: {
                    ondismiss: async () => {
                        if (!paymentResponseReceived) {
                            await recordFailureOnce(
                                "Payment window closed before payment completion"
                            );

                            setPaymentError(
                                "Payment was cancelled. You can retry using the same order."
                            );
                        }

                        setPaymentLoading(false);
                    }
                }
            };

            const razorpay = new window.Razorpay(options);

            // Handle payment failures
            razorpay.on("payment.failed", async (paymentResponse) => {
                await recordFailureOnce(
                    paymentResponse.error?.description ||
                    "Payment failed"
                );

                setPaymentError(
                    paymentResponse.error?.description ||
                    "Payment failed. Please try again."
                );

                setPaymentLoading(false);
            });

            razorpay.open();

        } catch (err) {
            console.error("Payment Initialization Error:", err);

            setPaymentError(
                err.response?.data?.message ||
                err.message ||
                "Unable to start payment. Please try again."
            );
        } finally {
            setPaymentLoading(false);
        }
    };

    // Format date
    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    };

    // Format status
    const formatStatus = (status) => {
        return status
            ? status.replace(/_/g, " ")
                .replace(/\b\w/g, char => char.toUpperCase())
            : "Not available";
    };

    // Order progress
    const orderSteps = [
        { status: "processing", label: "Processing", icon: Package },
        { status: "shipped", label: "Shipped", icon: Truck },
        { status: "delivered", label: "Delivered", icon: CheckCircle }
    ];

    const getProgressIndex = () => {
        if (order?.orderStatus === "delivered") return 2;
        if (order?.orderStatus === "shipped") return 1;
        if (order?.orderStatus === "processing") return 0;
        return -1;
    };

    const isCancelled = order?.orderStatus === "cancelled";

    const isPendingVerification =
        order?.prescription?.status === "pending" ||
        order?.orderStatus === "pending_verification";

    const isPrescriptionRejected =
        order?.prescription?.status === "rejected";

    const isPrescriptionApproved =
        order?.prescription?.status === "approved";

    const isPrescriptionNotRequired =
        order?.prescription?.status === "not_required";

    const isPaymentSuccessful = order?.paymentStatus === "paid";

    const canPay =
        !loading &&
        !isCancelled &&
        !isPaymentSuccessful &&
        (isPrescriptionApproved || isPrescriptionNotRequired) &&
        (
            order?.orderStatus === "pending_payment" ||
            order?.orderStatus === "processing"
        );

    return (
        <div className="order-details-page">

            {/* Navigation */}
            <nav className="order-details-navbar">
                <Link to="/" className="order-details-logo">
                    <HeartPulse size={27} />
                    MediCare
                </Link>

                <Link to="/my-orders" className="order-details-back">
                    <ArrowLeft size={17} />
                    My Orders
                </Link>
            </nav>

            {/* Loading */}
            {loading && (
                <div className="order-details-message">
                    Loading order details...
                </div>
            )}

            {/* Error */}
            {!loading && error && (
                <div className="order-details-error">
                    <XCircle size={22} />
                    {error}

                    <Link to="/my-orders">Back to My Orders</Link>
                </div>
            )}

            {/* Order Details */}
            {!loading && !error && order && (
                <main className="order-details-content">

                    {/* Page Heading */}
                    <section className="order-details-heading">
                        <span>ORDER INFORMATION</span>
                        <h1>Order Details</h1>
                        <p>
                            Order #{order._id.slice(-8).toUpperCase()}
                        </p>
                    </section>

                    {/* Order Summary */}
                    <section className="order-details-card">
                        <div className="order-details-summary">
                            <div>
                                <span>Order Date</span>
                                <strong>
                                    <CalendarDays size={16} />
                                    {formatDate(order.createdAt)}
                                </strong>
                            </div>

                            <div>
                                <span>Total Amount</span>
                                <strong className="order-details-amount">
                                    ₹{Number(order.totalAmount).toFixed(2)}
                                </strong>
                            </div>

                            <div>
                                <span>Order Status</span>
                                <strong className={`detail-status status-${order.orderStatus}`}>
                                    {formatStatus(order.orderStatus)}
                                </strong>
                            </div>
                        </div>
                    </section>

                    {/* Order Progress */}
                    {!isCancelled &&
                        !isPendingVerification &&
                        order.orderStatus !== "pending_payment" && (
                            <section className="order-details-card">
                                <h2>
                                    <Truck size={20} />
                                    Order Progress
                                </h2>

                                <div className="order-progress">
                                    {orderSteps.map((step, index) => {
                                        const StepIcon = step.icon;
                                        const active = index <= getProgressIndex();

                                        return (
                                            <div
                                                className={`order-progress-step ${active ? "active" : ""}`}
                                                key={step.status}
                                            >
                                                <div className="order-progress-icon">
                                                    <StepIcon size={20} />
                                                </div>

                                                <span>{step.label}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>
                        )}

                    {/* Prescription Pending */}
                    {isPendingVerification && (
                        <section className="order-details-notice">
                            <Clock size={21} />
                            Your order is waiting for pharmacist verification.
                            Payment will become available after approval.
                        </section>
                    )}

                    {/* Prescription Rejected */}
                    {isPrescriptionRejected && (
                        <section className="order-details-cancelled">
                            <XCircle size={21} />
                            Your prescription was rejected. Payment is unavailable
                            for this order.
                        </section>
                    )}

                    {/* Cancelled */}
                    {isCancelled && (
                        <section className="order-details-cancelled">
                            <XCircle size={21} />
                            This order has been cancelled.
                        </section>
                    )}

                    {/* Ordered Medicines */}
                    <section className="order-details-card">
                        <h2>
                            <Package size={20} />
                            Ordered Medicines
                        </h2>

                        <div className="order-details-items">
                            {order.items?.map((item, index) => (
                                <div
                                    className="order-details-item"
                                    key={item._id || index}
                                >
                                    <div className="order-details-medicine-icon">
                                        <Package size={22} />
                                    </div>

                                    <div className="order-details-medicine-info">
                                        <strong>
                                            {item.medicine?.name ||
                                                "Medicine unavailable"}
                                        </strong>

                                        <span>
                                            Quantity: {item.quantity}
                                        </span>
                                    </div>

                                    <strong>
                                        ₹{(
                                            Number(item.price) *
                                            Number(item.quantity)
                                        ).toFixed(2)}
                                    </strong>
                                </div>
                            ))}
                        </div>

                        <div className="order-details-total">
                            <span>Total</span>
                            <strong>
                                ₹{Number(order.totalAmount).toFixed(2)}
                            </strong>
                        </div>
                    </section>

                    {/* Delivery Address */}
                    <section className="order-details-card">
                        <h2>
                            <MapPin size={20} />
                            Delivery Address
                        </h2>

                        {order.deliveryAddress ? (
                            <div className="order-details-address">
                                <p>
                                    {order.deliveryAddress.addressLine}
                                </p>
                                <p>
                                    {order.deliveryAddress.city},{" "}
                                    {order.deliveryAddress.state} -{" "}
                                    {order.deliveryAddress.pincode}
                                </p>
                                <p>
                                    Phone: {order.deliveryAddress.phone}
                                </p>
                            </div>
                        ) : (
                            <p>Delivery address unavailable.</p>
                        )}
                    </section>

                    {/* Payment Information */}
                    <section className="order-details-card">
                        <h2>
                            <CreditCard size={20} />
                            Payment Information
                        </h2>

                        <div className="order-details-info-row">
                            <span>Payment Status</span>
                            <strong className={`detail-status status-${order.paymentStatus}`}>
                                {formatStatus(order.paymentStatus)}
                            </strong>
                        </div>

                        <div className="order-details-info-row">
                            <span>Order Amount</span>
                            <strong>
                                ₹{Number(order.totalAmount).toFixed(2)}
                            </strong>
                        </div>

                        {/* Payment Success */}
                        {isPaymentSuccessful && (
                            <div className="order-details-payment-success">
                                <CheckCircle size={19} />
                                Payment verified successfully. Your order is confirmed.
                            </div>
                        )}

                        {/* Payment Error */}
                        {paymentError && (
                            <div className="order-details-payment-error">
                                <AlertCircle size={19} />
                                <span>{paymentError}</span>
                            </div>
                        )}

                        {/* Pay / Retry Payment */}
                        {canPay && (
                            <div className="order-details-payment-action">
                                <p>
                                    {order.paymentStatus === "failed"
                                        ? "Your previous payment attempt failed. You can retry payment using this same order."
                                        : "Complete your payment to confirm your order. Your order will not be processed until payment is verified."}
                                </p>

                                <button
                                    type="button"
                                    className="order-details-pay-btn"
                                    onClick={handlePayment}
                                    disabled={paymentLoading}
                                >
                                    {paymentLoading ? (
                                        "Opening Payment..."
                                    ) : (
                                        <>
                                            <RefreshCw size={18} />
                                            {order.paymentStatus === "failed"
                                                ? "Retry Payment"
                                                : "Pay Now"}
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
                    </section>

                    {/* Prescription Information */}
                    <section className="order-details-card">
                        <h2>
                            <FileText size={20} />
                            Prescription Information
                        </h2>

                        <div className="order-details-info-row">
                            <span>Prescription Status</span>
                            <strong className={`detail-status status-${order.prescription?.status}`}>
                                {formatStatus(order.prescription?.status)}
                            </strong>
                        </div>

                        {order.prescription?.rejectionReason && (
                            <div className="order-details-rejection">
                                <strong>Rejection Reason</strong>
                                <p>
                                    {order.prescription.rejectionReason}
                                </p>
                            </div>
                        )}
                    </section>

                    {/* Back Button */}
                    <Link
                        to="/my-orders"
                        className="order-details-back-btn"
                    >
                        <ArrowLeft size={17} />
                        Back to My Orders
                    </Link>

                </main>
            )}
        </div>
    );
}

export default OrderDetails;
