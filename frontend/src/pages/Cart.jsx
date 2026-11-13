
import React from "react";
import { Link } from "react-router-dom";
import {
    ShoppingCart,
    Trash2,
    Plus,
    Minus,
    ArrowLeft,
    ShieldCheck
} from "lucide-react";

import { useCart } from "../context/CartContext";
import "../styles/Cart.css";

// Cart page component
function Cart() {
    const {
        cartItems,
        increaseQuantity,
        decreaseQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartTotal
    } = useCart();

    // Clear the entire cart
    const handleClearCart = () => {
        if (window.confirm("Are you sure you want to remove all items?")) {
            clearCart();
        }
    };

    return (
        <div className="cart-page">

            {/* Page Heading */}
            <div className="cart-header">
                <h1>Shopping Cart</h1>
                <p>Review your medicines before checkout.</p>
            </div>

            <div className="cart-container">

                {/* Cart Items Section */}
                <div className="cart-items-section">

                    <div className="cart-section-heading">
                        <h2>Your Items</h2>
                        <span>{cartCount} items</span>

                        {cartItems.length > 0 && (
                            <button
                                type="button"
                                className="clear-cart-btn"
                                onClick={handleClearCart}
                            >
                                <Trash2 size={16} />
                                Clear Cart
                            </button>
                        )}
                    </div>

                    {cartItems.length === 0 ? (
                        <div className="empty-cart">

                            <div className="empty-cart-icon">
                                <ShoppingCart size={55} />
                            </div>

                            <h2>Your cart is empty</h2>

                            <p>
                                You haven't added any medicines to your cart yet.
                            </p>

                            <Link
                                to="/medicines"
                                className="continue-shopping-btn"
                            >
                                <ArrowLeft size={18} />
                                Browse Medicines
                            </Link>

                        </div>
                    ) : (
                        <div className="cart-items-list">

                            {cartItems.map((item) => (
                                <div className="cart-item" key={item._id}>

                                    <div className="cart-item-image">
                                        <ShoppingCart size={30} />
                                    </div>

                                    <div className="cart-item-details">
                                        <h3>{item.name}</h3>
                                        <p>₹{Number(item.price).toFixed(2)}</p>

                                        {item.rxRequired && (
                                            <span className="cart-rx-badge">
                                                Prescription Required
                                            </span>
                                        )}
                                    </div>

                                    {/* Quantity Controls */}
                                    <div className="cart-quantity">

                                        <button
                                            type="button"
                                            onClick={() => decreaseQuantity(item._id)}
                                            title="Decrease quantity"
                                        >
                                            <Minus size={15} />
                                        </button>

                                        <span>{item.quantity}</span>

                                        <button
                                            type="button"
                                            onClick={() => increaseQuantity(item._id)}
                                            title="Increase quantity"
                                        >
                                            <Plus size={15} />
                                        </button>

                                    </div>

                                    {/* Item Subtotal */}
                                    <div className="cart-item-subtotal">
                                        ₹{(item.price * item.quantity).toFixed(2)}
                                    </div>

                                    {/* Remove Individual Item */}
                                    <button
                                        type="button"
                                        className="remove-cart-item"
                                        onClick={() => removeFromCart(item._id)}
                                        title="Remove item"
                                    >
                                        <Trash2 size={19} />
                                    </button>

                                </div>
                            ))}

                        </div>
                    )}

                </div>

                {/* Order Summary */}
                <div className="cart-summary">

                    <h2>Order Summary</h2>

                    <div className="summary-row">
                        <span>Subtotal</span>
                        <span>₹{cartTotal.toFixed(2)}</span>
                    </div>

                    <div className="summary-row">
                        <span>Delivery Charges</span>
                        <span>₹0.00</span>
                    </div>

                    <div className="summary-divider"></div>

                    <div className="summary-total">
                        <span>Total Amount</span>
                        <span>₹{cartTotal.toFixed(2)}</span>
                    </div>

                    {cartItems.length > 0 ? (
                        <Link
                            to="/checkout"
                            className="checkout-btn"
                        >
                            Proceed to Checkout
                        </Link>
                    ) : (
                        <button
                            type="button"
                            className="checkout-btn"
                            disabled
                        >
                            Proceed to Checkout
                        </button>
                    )}

                    <div className="cart-security">
                        <ShieldCheck size={18} />
                        <span>Secure and verified ordering</span>
                    </div>

                </div>

            </div>

            {/* Continue Shopping */}
            <Link to="/medicines" className="back-to-medicines">
                <ArrowLeft size={17} />
                Continue Shopping
            </Link>

        </div>
    );
}

export default Cart;
