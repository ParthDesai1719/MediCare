
import React, { useEffect, useState } from "react";
import {
    Search,
    Plus,
    Pencil,
    RefreshCw,
    Pill,
    X,
    Package,
    ImagePlus,
    Upload
} from "lucide-react";

import API from "../../services/api";
import "../../styles/admin/AdminMedicines.css";

const initialForm = {
    name: "",
    description: "",
    category: "",
    price: "",
    image: "",
    rxRequired: false
};

function AdminMedicines() {
    const [medicines, setMedicines] = useState([]);
    const [search, setSearch] = useState("");
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Fetch all medicines
    const fetchMedicines = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/medicines");

            setMedicines(response.data.medicines || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load medicines."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMedicines();
    }, []);

    // Handle normal form inputs
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value
        }));
    };

    // Handle medicine image selection
    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        setError("");

        if (!file.type.startsWith("image/")) {
            setError("Please select a valid image file.");
            e.target.value = "";
            return;
        }

        if (file.size > 1024 * 1024) {
            setError("Image size must be less than 1 MB.");
            e.target.value = "";
            return;
        }

        const reader = new FileReader();

        reader.onloadend = () => {
            if (typeof reader.result === "string") {
                setForm((prev) => ({
                    ...prev,
                    image: reader.result
                }));
            }
        };

        reader.onerror = () => {
            setError("Unable to read the selected image.");
        };

        reader.readAsDataURL(file);
    };

    // Open add medicine form
    const openAddForm = () => {
        setEditingId(null);
        setForm(initialForm);
        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // Open edit medicine form
    const openEditForm = (medicine) => {
        setEditingId(medicine._id);

        setForm({
            name: medicine.name || "",
            description: medicine.description || "",
            category: medicine.category || "",
            price: medicine.price ?? "",
            image: medicine.image || "",
            rxRequired: Boolean(medicine.rxRequired)
        });

        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // Close form
    const closeForm = () => {
        setShowForm(false);
        setEditingId(null);
        setForm(initialForm);
        setError("");
    };

    // Remove selected image
    const removeImage = () => {
        setForm((prev) => ({
            ...prev,
            image: ""
        }));
    };

    // Submit medicine form
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        const price = Number(form.price);

        if (!Number.isFinite(price) || price < 0) {
            setError("Please enter a valid medicine price.");
            return;
        }

        if (!form.name.trim() ||
            !form.description.trim() ||
            !form.category.trim()) {
            setError("Please fill in all required fields.");
            return;
        }

        const isEditing = Boolean(editingId);

        const payload = {
            ...form,
            name: form.name.trim(),
            description: form.description.trim(),
            category: form.category.trim(),
            price
        };

        try {
            setSaving(true);

            if (isEditing) {
                await API.put(
                    `/medicines/${editingId}`,
                    payload
                );
            } else {
                await API.post("/medicines", payload);
            }

            closeForm();

            await fetchMedicines();

            setSuccess(
                isEditing
                    ? "Medicine updated successfully."
                    : "Medicine added successfully."
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save medicine."
            );
        } finally {
            setSaving(false);
        }
    };

    // Search medicines
    const filteredMedicines = medicines.filter((medicine) =>
        `${medicine.name} ${medicine.category}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    // Calculate total stock
    const getTotalStock = (medicine) =>
        (medicine.batches || []).reduce(
            (total, batch) =>
                total + Number(batch.quantity || 0),
            0
        );

    return (
        <div className="admin-medicines">

            {/* Page Heading */}
            <div className="admin-medicines-heading">
                <div>
                    <h1>Medicine Management</h1>
                    <p>
                        Manage your pharmacy medicine catalogue.
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-medicine-add-btn"
                    onClick={openAddForm}
                >
                    <Plus size={18} />
                    Add Medicine
                </button>
            </div>

            {/* Success Message */}
            {success && (
                <div className="admin-medicine-success">
                    {success}
                </div>
            )}

            {/* General Error */}
            {error && !showForm && (
                <div className="admin-medicine-error">
                    {error}
                </div>
            )}

            {/* Add / Edit Form */}
            {showForm && (
                <div className="admin-medicine-form-card">

                    <div className="admin-medicine-form-heading">
                        <div>
                            <h2>
                                {editingId
                                    ? "Edit Medicine"
                                    : "Add New Medicine"}
                            </h2>

                            <p>
                                Enter the medicine information below.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="admin-medicine-close-btn"
                            onClick={closeForm}
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {error && (
                        <div className="admin-medicine-error">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>

                        <div className="admin-medicine-form-grid">

                            {/* Medicine Name */}
                            <div className="admin-medicine-field">
                                <label>Medicine Name *</label>

                                <input
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="Enter medicine name"
                                    required
                                />
                            </div>

                            {/* Category */}
                            <div className="admin-medicine-field">
                                <label>Category *</label>

                                <input
                                    name="category"
                                    value={form.category}
                                    onChange={handleChange}
                                    placeholder="e.g. Pain Relief"
                                    required
                                />
                            </div>

                            {/* Price */}
                            <div className="admin-medicine-field">
                                <label>Price (₹) *</label>

                                <input
                                    type="number"
                                    name="price"
                                    value={form.price}
                                    onChange={handleChange}
                                    min="0"
                                    step="0.01"
                                    placeholder="Enter price"
                                    required
                                />
                            </div>

                            {/* Medicine Image Picker */}
                            <div className="admin-medicine-field">
                                <label>Medicine Image</label>

                                <div className="admin-image-picker">

                                    {form.image ? (
                                        <div className="admin-image-preview-wrapper">
                                            <img
                                                src={form.image}
                                                alt="Medicine preview"
                                                className="admin-image-preview"
                                            />

                                            <button
                                                type="button"
                                                className="admin-image-remove-btn"
                                                onClick={removeImage}
                                                aria-label="Remove image"
                                            >
                                                <X size={16} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="admin-image-placeholder">
                                            <ImagePlus size={32} />
                                            <span>
                                                No image selected
                                            </span>
                                        </div>
                                    )}

                                    <label
                                        htmlFor="medicineImage"
                                        className="admin-image-select-btn"
                                    >
                                        <Upload size={16} />
                                        {form.image
                                            ? "Change Image"
                                            : "Choose Image"}
                                    </label>

                                    <input
                                        type="file"
                                        id="medicineImage"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={handleImageChange}
                                    />

                                    <small>
                                        JPG, PNG or WebP · Maximum 1 MB
                                    </small>
                                </div>
                            </div>

                            {/* Description */}
                            <div className="admin-medicine-field full">
                                <label>Description *</label>

                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleChange}
                                    placeholder="Enter medicine description"
                                    rows="4"
                                    required
                                />
                            </div>

                            {/* Prescription Required */}
                            <div className="admin-medicine-checkbox">
                                <input
                                    type="checkbox"
                                    id="rxRequired"
                                    name="rxRequired"
                                    checked={form.rxRequired}
                                    onChange={handleChange}
                                />

                                <label htmlFor="rxRequired">
                                    Prescription required
                                </label>
                            </div>

                        </div>

                        {/* Form Actions */}
                        <div className="admin-medicine-form-actions">

                            <button
                                type="button"
                                className="admin-medicine-cancel-btn"
                                onClick={closeForm}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="admin-medicine-save-btn"
                                disabled={saving}
                            >
                                {saving
                                    ? "Saving..."
                                    : editingId
                                        ? "Update Medicine"
                                        : "Add Medicine"}
                            </button>

                        </div>

                    </form>
                </div>
            )}

            {/* Medicine Summary */}
            <div className="admin-medicines-summary">

                <div className="admin-medicines-summary-icon">
                    <Pill size={23} />
                </div>

                <div>
                    <strong>{medicines.length}</strong>
                    <span>Total medicines in catalogue</span>
                </div>

            </div>

            {/* Search and Refresh */}
            <div className="admin-medicines-toolbar">

                <div className="admin-medicines-search">
                    <Search size={19} />

                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search medicine name or category..."
                    />
                </div>

                <button
                    type="button"
                    className="admin-medicines-refresh"
                    onClick={fetchMedicines}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>

            </div>

            {/* Medicine Table */}
            <div className="admin-medicines-table-wrapper">

                <table className="admin-medicines-table">

                    <thead>
                        <tr>
                            <th>Medicine</th>
                            <th>Category</th>
                            <th>Price</th>
                            <th>Total Stock</th>
                            <th>Prescription</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>

                        {loading ? (
                            <tr>
                                <td
                                    colSpan="6"
                                    className="admin-medicines-empty"
                                >
                                    Loading medicines...
                                </td>
                            </tr>
                        ) : filteredMedicines.length === 0 ? (
                            <tr>
                                <td
                                    colSpan="6"
                                    className="admin-medicines-empty"
                                >
                                    No medicines found.
                                </td>
                            </tr>
                        ) : (
                            filteredMedicines.map((medicine) => (

                                <tr key={medicine._id}>

                                    <td>
                                        <div className="admin-medicine-name-cell">

                                            {medicine.image ? (
                                                <img
                                                    src={medicine.image}
                                                    alt={medicine.name}
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = "none";
                                                    }}
                                                />
                                            ) : (
                                                <div className="admin-medicine-placeholder">
                                                    <Pill size={19} />
                                                </div>
                                            )}

                                            <strong>
                                                {medicine.name}
                                            </strong>

                                        </div>
                                    </td>

                                    <td>{medicine.category}</td>

                                    <td>
                                        ₹{Number(medicine.price).toFixed(2)}
                                    </td>

                                    <td>
                                        <span className="admin-medicine-stock">
                                            <Package size={15} />
                                            {getTotalStock(medicine)}
                                        </span>
                                    </td>

                                    <td>
                                        <span
                                            className={`admin-rx-badge ${
                                                medicine.rxRequired
                                                    ? "required"
                                                    : "not-required"
                                            }`}
                                        >
                                            {medicine.rxRequired
                                                ? "Required"
                                                : "Not Required"}
                                        </span>
                                    </td>

                                    <td>
                                        <button
                                            type="button"
                                            className="admin-medicine-edit-btn"
                                            onClick={() => openEditForm(medicine)}
                                        >
                                            <Pencil size={15} />
                                            Edit
                                        </button>
                                    </td>

                                </tr>

                            ))
                        )}

                    </tbody>

                </table>

            </div>

        </div>
    );
}

export default AdminMedicines;
