
import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
    Search,
    Pill,
    ShoppingCart,
    AlertCircle,
    LogIn,
    ArrowLeft,
} from "lucide-react";

import API from "../services/api";
import { useCart } from "../context/CartContext";
import "../styles/Medicines.css";

// Medicine image component with fallback
function MedicineImage({ image, name }) {
    const [imageFailed, setImageFailed] = useState(false);

    useEffect(() => {
        setImageFailed(false);
    }, [image]);

    return (
        <div className="medicine-image">
            {image && !imageFailed ? (
                <img
                    src={image}
                    alt={name}
                    className="medicine-product-image"
                    onError={() => setImageFailed(true)}
                />
            ) : (
                <Pill size={45} />
            )}
        </div>
    );
}

// Medicines page component
function Medicines() {
    const [medicines, setMedicines] = useState([]);
    const [searchParams] = useSearchParams();

    const query = searchParams.get("search") || "";

    const [search, setSearch] = useState(query);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const { addToCart } = useCart();
    const navigate = useNavigate();

    // Check whether the user is a logged-in customer
    const token = localStorage.getItem("token");

    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }

    const isCustomer = Boolean(token && user?.role === "customer");

    // Sync search field when URL search parameter changes
    useEffect(() => {
        setSearch(query);
    }, [query]);

    // Fetch medicines from backend
    useEffect(() => {
        const fetchMedicines = async () => {
            try {
                const response = await API.get("/medicines");
                setMedicines(response.data.medicines || []);
            } catch (err) {
                setError("Unable to load medicines. Please try again.");
                console.error("Medicine fetch error:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchMedicines();
    }, []);

    // Calculate available stock from non-expired batches
    const getAvailableStock = (batches) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        return (batches || []).reduce((total, batch) => {
            const expiryDate = new Date(batch.expiryDate);

            if (expiryDate >= today) {
                return total + Number(batch.quantity || 0);
            }

            return total;
        }, 0);
    };

    // Filter medicines using search text
    const filteredMedicines = medicines.filter((medicine) =>
        medicine.name.toLowerCase().includes(search.trim().toLowerCase())
    );

    // Handle medicine ordering
    const handleAddToCart = (medicine) => {
        if (!isCustomer) {
            navigate("/login");
            return;
        }

        addToCart(medicine);
        alert(`${medicine.name} added to cart!`);
    };

    return (
        <div className="medicines-page">

            <div className="medicines-back">
                <button type="button" onClick={() => navigate("/")}>
                    <ArrowLeft size={18} />
                    Back to Home
                </button>
            </div>

            {/* Page Heading */}
            <div className="medicines-header">
                <div>
                    <span className="medicines-tag">Our Products</span>
                    <h1>Explore Medicines</h1>
                    <p>Find the medicines you need with MediCare.</p>
                </div>
            </div>

            {/* Search Bar */}
            <div className="medicine-search">
                <Search size={21} />

                <input
                    type="text"
                    placeholder="Search medicines by name..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {/* Loading Message */}
            {loading && (
                <p className="medicine-message">
                    Loading medicines...
                </p>
            )}

            {/* Error Message */}
            {!loading && error && (
                <p className="medicine-error">
                    <AlertCircle size={18} />
                    {error}
                </p>
            )}

            {/* Medicine Cards */}
            {!loading && !error && (
                <>
                    <div className="medicine-results">
                        <div className="medicine-results-info">
                            <h2>
                                {search.trim()
                                    ? `Search Results for "${search.trim()}"`
                                    : "Available Medicines"}
                            </h2>

                            <span>
                                {filteredMedicines.length} medicines found
                            </span>
                        </div>

                        <button
                            type="button"
                            className="medicines-view-cart"
                            onClick={() => navigate("/cart")}
                        >
                            <ShoppingCart size={18} />
                            View Cart
                        </button>
                    </div>

                    {filteredMedicines.length > 0 ? (
                        <div className="medicine-grid">

                            {filteredMedicines.map((medicine) => {
                                const stock = getAvailableStock(
                                    medicine.batches
                                );

                                return (
                                    <div
                                        className="medicine-card"
                                        key={medicine._id}
                                    >

                                        {/* Medicine Image */}
                                        <MedicineImage
                                            image={medicine.image}
                                            name={medicine.name}
                                        />

                                        <div className="medicine-details">

                                            <div className="medicine-badges">

                                                {medicine.rxRequired && (
                                                    <span className="rx-badge">
                                                        Rx Required
                                                    </span>
                                                )}

                                                <span className="category-badge">
                                                    {medicine.category}
                                                </span>

                                            </div>

                                            <h3>{medicine.name}</h3>

                                            <p className="medicine-description">
                                                {medicine.description}
                                            </p>

                                            <div className="medicine-price">
                                                ₹{medicine.price}
                                            </div>

                                            <p className="medicine-stock">
                                                {stock > 0
                                                    ? `${stock} units available`
                                                    : "Out of stock"}
                                            </p>

                                            {/* Customer Ordering Button */}
                                            <button
                                                className="medicine-cart-btn"
                                                disabled={
                                                    isCustomer && stock === 0
                                                }
                                                onClick={() =>
                                                    handleAddToCart(medicine)
                                                }
                                            >
                                                {isCustomer ? (
                                                    <>
                                                        <ShoppingCart size={17} />
                                                        {stock > 0
                                                            ? "Add to Cart"
                                                            : "Out of Stock"}
                                                    </>
                                                ) : (
                                                    <>
                                                        <LogIn size={17} />
                                                        Login to Order
                                                    </>
                                                )}
                                            </button>

                                        </div>
                                    </div>
                                );
                            })}

                        </div>
                    ) : (
                        <div className="no-medicines">
                            <Pill size={40} />
                            <h3>No medicines found</h3>
                            <p>
                                Try searching with another medicine name.
                            </p>
                        </div>
                    )}
                </>
            )}

        </div>
    );
}

export default Medicines;
