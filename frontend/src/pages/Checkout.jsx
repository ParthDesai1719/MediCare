
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    ArrowLeft,
    MapPin,
    Phone,
    Package,
    ShieldCheck,
    Upload,
    CheckCircle,
    AlertCircle,
    ShoppingCart,
    CreditCard,
    RefreshCw
} from "lucide-react";

import API from "../services/api";
import { useCart } from "../context/CartContext";
import "../styles/Checkout.css";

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

// Checkout page component
function Checkout() {
    const { cartItems, cartTotal } = useCart();

    const [address, setAddress] = useState({
        phone: "",
        addressLine: "",
        city: "",
        state: "",
        pincode: ""
    });

    const [prescription, setPrescription] = useState(null);
    const [loadingAddress, setLoadingAddress] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [paymentLoading, setPaymentLoading] = useState(false);
    const [error, setError] = useState("");
    const [successOrder, setSuccessOrder] = useState(null);

    // Check whether any medicine requires a prescription
    const requiresPrescription = cartItems.some(
        (item) => item.rxRequired
    );

    // Get logged-in customer information
    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }

    // Load customer's saved address
    useEffect(() => {
        const fetchAddress = async () => {
            try {
                const response = await API.get("/auth/address");

                if (response.data.savedAddress) {
                    setAddress({
                        phone: response.data.savedAddress.phone || "",
                        addressLine: response.data.savedAddress.addressLine || "",
                        city: response.data.savedAddress.city || "",
                        state: response.data.savedAddress.state || "",
                        pincode: response.data.savedAddress.pincode || ""
                    });
                }
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load your saved address."
                );
            } finally {
                setLoadingAddress(false);
            }
        };

        fetchAddress();
    }, []);

    // Handle address field changes
    const handleAddressChange = (e) => {
        const { name, value } = e.target;

        setAddress((previousAddress) => ({
            ...previousAddress,
            [name]: value
        }));
    };

    // Handle prescription selection
    const handlePrescriptionChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) {
            setPrescription(null);
            return;
        }

        const allowedTypes = [
            "application/pdf",
            "image/jpeg",
            "image/png"
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Please upload a PDF, JPG or PNG prescription.");
            e.target.value = "";
            setPrescription(null);
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Prescription file must not exceed 5 MB.");
            e.target.value = "";
            setPrescription(null);
            return;
        }

        setError("");
        setPrescription(file);
    };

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
                setSuccessOrder(response.data.order);
            }
        } catch (err) {
            console.error(
                "Unable to record failed payment:",
                err.response?.data?.message || err.message
            );
        }
    };

    // Open Razorpay for an existing MediCare order
    const initiatePayment = async (order) => {
        if (!order?._id) {
            setError("Invalid order. Please try again.");
            return;
        }

        setError("");
        setPaymentLoading(true);

        try {
            // Load Razorpay checkout
            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {
                throw new Error(
                    "Unable to load Razorpay. Please check your internet connection and retry."
                );
            }

            // Request a Razorpay order from backend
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
                if (failureRecorded || paymentResponseReceived) {
                    return;
                }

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
                    name: user?.name || "",
                    email: user?.email || "",
                    contact: address.phone || ""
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
                    setError("");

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

                        setSuccessOrder(verificationResponse.data.order);

                        setError("");
                    } catch (err) {
                        console.error(
                            "Payment verification error:",
                            err.response?.data?.message || err.message
                        );

                        setError(
                            err.response?.data?.message ||
                            "Payment was submitted but could not be verified. Please contact support before attempting another payment."
                        );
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

                            setError(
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
                paymentResponseReceived = false;

                await recordFailureOnce(
                    paymentResponse.error?.description ||
                    "Payment failed"
                );

                setError(
                    paymentResponse.error?.description ||
                    "Payment failed. Please try again."
                );

                setPaymentLoading(false);
            });

            razorpay.open();

        } catch (err) {
            console.error("Payment Initialization Error:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to start payment. Please retry."
            );
        } finally {
            setPaymentLoading(false);
        }
    };

    // Place customer order
    const handleCheckout = async (e) => {
        e.preventDefault();

        setError("");

        if (cartItems.length === 0) {
            setError("Your cart is empty.");
            return;
        }

        if (requiresPrescription && !prescription) {
            setError("Please upload a prescription for your medicines.");
            return;
        }

        setSubmitting(true);

        try {
            // Save or update customer's reusable address
            await API.put("/auth/address", address);

            // Prepare multipart order data
            const formData = new FormData();

            const items = cartItems.map((item) => ({
                medicine: item._id,
                quantity: item.quantity
            }));

            formData.append("items", JSON.stringify(items));

            if (prescription) {
                formData.append("prescription", prescription);
            }

            // Create MediCare order
            const response = await API.post("/orders", formData);

            const createdOrder = response.data.order;

            setSuccessOrder(createdOrder);

            // Prescription orders wait for pharmacist approval.
            // Normal orders proceed directly to Razorpay.
            if (
                createdOrder.prescription?.status === "not_required"
            ) {
                await initiatePayment(createdOrder);
            }

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to place your order. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    };

    // Empty cart handling
    if (!loadingAddress && cartItems.length === 0 && !successOrder) {
        return (
            <div className="checkout-page">
                <div className="checkout-empty">
                    <ShoppingCart size={55} />
                    <h2>Your cart is empty</h2>
                    <p>Add medicines before proceeding to checkout.</p>

                    <Link to="/medicines" className="checkout-primary-btn">
                        Browse Medicines
                    </Link>
                </div>
            </div>
        );
    }

    // Order confirmation screen
    if (successOrder) {
        const isPrescriptionPending =
            successOrder.prescription?.status === "pending";

        const isPrescriptionRejected =
            successOrder.prescription?.status === "rejected";

        const isPaymentSuccessful =
            successOrder.paymentStatus === "paid";

        const canRetryPayment =
            !isPrescriptionPending &&
            !isPrescriptionRejected &&
            !isPaymentSuccessful &&
            successOrder.orderStatus !== "cancelled";

        return (
            <div className="checkout-page">
                <div className="checkout-success">
                    <div className="checkout-success-icon">
                        <CheckCircle size={55} />
                    </div>

                    <h1>
                        {isPaymentSuccessful
                            ? "Payment Successful!"
                            : isPrescriptionPending
                                ? "Order Submitted Successfully!"
                                : "Order Created Successfully!"}
                    </h1>

                    <p>
                        {isPaymentSuccessful
                            ? "Your payment has been verified and your order is being processed."
                            : isPrescriptionPending
                                ? "Your order is waiting for pharmacist prescription verification."
                                : "Your order has been recorded in MediCare. Complete payment to confirm it."}
                    </p>

                    <div className="checkout-order-info">
                        <div>
                            <span>Order ID</span>
                            <strong>{successOrder._id}</strong>
                        </div>

                        <div>
                            <span>Order Amount</span>
                            <strong>
                                ₹{Number(successOrder.totalAmount).toFixed(2)}
                            </strong>
                        </div>

                        <div>
                            <span>Order Status</span>
                            <strong>
                                {successOrder.orderStatus?.replace(/_/g, " ")}
                            </strong>
                        </div>

                        <div>
                            <span>Payment Status</span>
                            <strong>
                                {successOrder.paymentStatus || "pending"}
                            </strong>
                        </div>
                    </div>

                    {isPrescriptionPending && (
                        <p className="checkout-status-note">
                            Your prescription is awaiting pharmacist approval.
                            Payment will become available after approval.
                        </p>
                    )}

                    {isPrescriptionRejected && (
                        <p className="checkout-status-note">
                            Your prescription was rejected. Please review
                            the prescription status and contact support.
                        </p>
                    )}

                    {isPaymentSuccessful && (
                        <p className="checkout-status-note">
                            Payment verified successfully. Your order is now
                            being processed.
                        </p>
                    )}

                    {canRetryPayment && (
                        <>
                            <p className="checkout-status-note">
                                {successOrder.paymentStatus === "failed"
                                    ? "Your previous payment attempt failed. You can retry payment using this same order."
                                    : "Payment is still pending. Complete your payment to confirm the order."}
                            </p>

                            {error && (
                                <div className="checkout-error">
                                    <AlertCircle size={18} />
                                    <span>{error}</span>
                                </div>
                            )}

                            <button
                                type="button"
                                className="checkout-place-order"
                                onClick={() => initiatePayment(successOrder)}
                                disabled={paymentLoading}
                            >
                                {paymentLoading ? (
                                    "Opening Payment..."
                                ) : (
                                    <>
                                        <RefreshCw size={18} />
                                        Retry Payment
                                    </>
                                )}
                            </button>
                        </>
                    )}

                    <Link to="/my-orders" className="checkout-primary-btn">
                        View My Orders
                    </Link>

                    <Link to="/medicines" className="checkout-back">
                        Continue Shopping
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="checkout-page">

            {/* Page Header */}
            <div className="checkout-header">
                <Link to="/cart" className="checkout-back">
                    <ArrowLeft size={18} />
                    Back to Cart
                </Link>

                <h1>Checkout</h1>

                <p>
                    Complete your delivery information and place your order.
                </p>
            </div>

            {loadingAddress ? (
                <p className="checkout-loading">
                    Loading your saved address...
                </p>
            ) : (
                <form onSubmit={handleCheckout} className="checkout-layout">

                    {/* Left Section */}
                    <div className="checkout-main">

                        {/* Delivery Address */}
                        <section className="checkout-card">
                            <div className="checkout-section-heading">
                                <MapPin size={23} />

                                <div>
                                    <h2>Delivery Address</h2>
                                    <p>
                                        Your saved address can be edited anytime.
                                    </p>
                                </div>
                            </div>

                            <div className="checkout-profile">
                                <strong>{user?.name || "Customer"}</strong>
                                <span>{user?.email || ""}</span>
                            </div>

                            <div className="checkout-form-grid">

                                <div className="checkout-field full-width">
                                    <label htmlFor="phone">
                                        <Phone size={16} />
                                        Mobile Number
                                    </label>

                                    <input
                                        id="phone"
                                        type="tel"
                                        name="phone"
                                        placeholder="10-digit mobile number"
                                        value={address.phone}
                                        onChange={handleAddressChange}
                                        pattern="[6-9][0-9]{9}"
                                        maxLength={10}
                                        required
                                    />
                                </div>

                                <div className="checkout-field full-width">
                                    <label htmlFor="addressLine">
                                        House / Flat / Street
                                    </label>

                                    <textarea
                                        id="addressLine"
                                        name="addressLine"
                                        placeholder="Enter your complete delivery address"
                                        value={address.addressLine}
                                        onChange={handleAddressChange}
                                        rows={3}
                                        required
                                    />
                                </div>

                                <div className="checkout-field">
                                    <label htmlFor="city">City</label>

                                    <input
                                        id="city"
                                        type="text"
                                        name="city"
                                        placeholder="Enter city"
                                        value={address.city}
                                        onChange={handleAddressChange}
                                        required
                                    />
                                </div>

                                <div className="checkout-field">
                                    <label htmlFor="state">State</label>

                                    <input
                                        id="state"
                                        type="text"
                                        name="state"
                                        placeholder="Enter state"
                                        value={address.state}
                                        onChange={handleAddressChange}
                                        required
                                    />
                                </div>

                                <div className="checkout-field full-width">
                                    <label htmlFor="pincode">PIN Code</label>

                                    <input
                                        id="pincode"
                                        type="text"
                                        name="pincode"
                                        placeholder="6-digit PIN code"
                                        value={address.pincode}
                                        onChange={handleAddressChange}
                                        pattern="[1-9][0-9]{5}"
                                        maxLength={6}
                                        required
                                    />
                                </div>

                            </div>
                        </section>

                        {/* Prescription Upload */}
                        {requiresPrescription && (
                            <section className="checkout-card">
                                <div className="checkout-section-heading">
                                    <ShieldCheck size={23} />

                                    <div>
                                        <h2>Prescription Upload</h2>
                                        <p>
                                            A prescription is required for one
                                            or more medicines in your cart.
                                        </p>
                                    </div>
                                </div>

                                <label
                                    htmlFor="prescription"
                                    className="prescription-upload"
                                >
                                    <Upload size={30} />

                                    <strong>
                                        {prescription
                                            ? prescription.name
                                            : "Upload Your Prescription"}
                                    </strong>

                                    <span>
                                        PDF, JPG or PNG · Maximum 5 MB
                                    </span>
                                </label>

                                <input
                                    id="prescription"
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                                    onChange={handlePrescriptionChange}
                                    hidden
                                    required
                                />
                            </section>
                        )}

                    </div>

                    {/* Right Section: Order Summary */}
                    <aside className="checkout-summary">
                        <div className="checkout-summary-heading">
                            <Package size={22} />
                            <h2>Order Summary</h2>
                        </div>

                        <div className="checkout-summary-items">
                            {cartItems.map((item) => (
                                <div
                                    className="checkout-summary-item"
                                    key={item._id}
                                >
                                    <div>
                                        <strong>{item.name}</strong>
                                        <span>Quantity: {item.quantity}</span>

                                        {item.rxRequired && (
                                            <small>Prescription Required</small>
                                        )}
                                    </div>

                                    <strong>
                                        ₹{(item.price * item.quantity).toFixed(2)}
                                    </strong>
                                </div>
                            ))}
                        </div>

                        <div className="checkout-summary-row">
                            <span>Subtotal</span>
                            <span>₹{cartTotal.toFixed(2)}</span>
                        </div>

                        <div className="checkout-summary-row">
                            <span>Delivery Charges</span>
                            <span>₹0.00</span>
                        </div>

                        <div className="checkout-summary-total">
                            <span>Total Amount</span>
                            <strong>₹{cartTotal.toFixed(2)}</strong>
                        </div>

                        {error && (
                            <div className="checkout-error">
                                <AlertCircle size={18} />
                                <span>{error}</span>
                            </div>
                        )}

                        <button
                            type="submit"
                            className="checkout-place-order"
                            disabled={submitting || loadingAddress}
                        >
                            {submitting
                                ? "Placing Order..."
                                : requiresPrescription
                                    ? "Submit for Verification"
                                    : "Place Order & Pay"}
                        </button>

                        <div className="checkout-security">
                            <ShieldCheck size={18} />
                            <span>
                                Secure ordering and Razorpay payment
                            </span>
                        </div>
                    </aside>

                </form>
            )}
        </div>
    );
}

export default Checkout;
