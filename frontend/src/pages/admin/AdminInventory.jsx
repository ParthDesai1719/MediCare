import React, { useEffect, useMemo, useState } from "react";
import {
    Search,
    Plus,
    Pencil,
    Trash2,
    RefreshCw,
    Package,
    AlertTriangle,
    CalendarClock,
    X,
    Boxes
} from "lucide-react";
import API from "../../services/api";
import "../../styles/admin/AdminInventory.css";

const initialForm = {
    medicineId: "",
    batchNumber: "",
    quantity: "",
    expiryDate: ""
};

const DAY_MS = 24 * 60 * 60 * 1000;

// Compare calendar dates consistently, without UTC/local timezone shifts.
const getDateKey = (value) => {
    if (!value) return null;

    const datePart = String(value).slice(0, 10);
    const [year, month, day] = datePart.split("-").map(Number);

    if (!year || !month || !day) return null;

    return Date.UTC(year, month - 1, day);
};

const getTodayDateKey = () => {
    const now = new Date();

    return Date.UTC(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );
};

const formatExpiryDate = (value) => {
    const dateKey = getDateKey(value);

    if (dateKey === null) return "—";

    return new Date(dateKey).toLocaleDateString("en-IN", {
        timeZone: "UTC"
    });
};

function AdminInventory() {
    const [medicines, setMedicines] = useState([]);
    const [expiringBatches, setExpiringBatches] = useState([]);

    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");

    const [form, setForm] = useState(initialForm);
    const [editingBatch, setEditingBatch] = useState(null);

    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [today, setToday] = useState(getTodayDateKey);

    // Fetch inventory and expiring batches
    const fetchInventory = async () => {
        try {
            setLoading(true);
            setError("");

            const [medicineResponse, expiryResponse] =
                await Promise.all([
                    API.get("/medicines"),
                    API.get("/admin/expiring-batches")
                ]);

            setMedicines(
                medicineResponse.data.medicines || []
            );

            setExpiringBatches(
                expiryResponse.data.batches || []
            );
        } catch (err) {
            console.error("Inventory fetch error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load inventory."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchInventory();
    }, []);

    // Automatically update the current date every minute
    useEffect(() => {
        const interval = setInterval(() => {
            setToday(getTodayDateKey());
        }, 60 * 1000);

        return () => clearInterval(interval);
    }, []);

    // Convert date to input format
    const formatDateForInput = (date) => {
        if (!date) return "";

        return new Date(date).toISOString().split("T")[0];
    };

    // Open add batch form
    const openAddForm = () => {
        setEditingBatch(null);

        setForm({
            ...initialForm,
            medicineId: medicines[0]?._id || ""
        });

        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // Open edit batch form
    const openEditForm = (medicine, batch) => {
        setEditingBatch({
            medicineId: medicine._id,
            batchId: batch._id,
            medicineName: medicine.name,
            batchNumber: batch.batchNumber
        });

        setForm({
            medicineId: medicine._id,
            batchNumber: batch.batchNumber || "",
            quantity: batch.quantity ?? "",
            expiryDate: formatDateForInput(batch.expiryDate)
        });

        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // Close form
    const closeForm = () => {
        setShowForm(false);
        setEditingBatch(null);
        setForm(initialForm);
        setError("");
    };

    // Handle inputs
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // Add or update batch
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        const quantity = Number(form.quantity);

        if (!Number.isInteger(quantity) || quantity < 0) {
            setError("Enter a valid whole-number quantity.");
            return;
        }

        if (!editingBatch && quantity <= 0) {
            setError("New batch quantity must be greater than zero.");
            return;
        }

        if (!form.expiryDate) {
            setError("Please select an expiry date.");
            return;
        }

        try {
            setSaving(true);

            if (editingBatch) {
                await API.put(
                    `/admin/medicines/${editingBatch.medicineId}/batches/${editingBatch.batchId}`,
                    {
                        quantity,
                        expiryDate: form.expiryDate
                    }
                );

                setSuccess("Batch updated successfully.");
            } else {
                if (!form.medicineId || !form.batchNumber.trim()) {
                    setError("Please select a medicine and enter a batch number.");
                    return;
                }

                await API.post(
                    `/admin/medicines/${form.medicineId}/batches`,
                    {
                        batchNumber: form.batchNumber.trim(),
                        quantity,
                        expiryDate: form.expiryDate
                    }
                );

                setSuccess("New batch added successfully.");
            }

            closeForm();
            await fetchInventory();

            setSuccess(
                editingBatch
                    ? "Batch updated successfully."
                    : "New batch added successfully."
            );
        } catch (err) {
            console.error("Batch save error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to save batch."
            );
        } finally {
            setSaving(false);
        }
    };

    // Delete batch
    const handleDelete = async (medicine, batch) => {
        const confirmed = window.confirm(
            `Delete batch ${batch.batchNumber} of ${medicine.name}?`
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await API.delete(
                `/admin/medicines/${medicine._id}/batches/${batch._id}`
            );

            setSuccess("Batch deleted successfully.");

            await fetchInventory();
        } catch (err) {
            console.error("Batch delete error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to delete batch."
            );
        }
    };

    // Flatten medicine batches for table display
    const allBatches = useMemo(() => {
        return medicines.flatMap((medicine) =>
            (medicine.batches || []).map((batch) => ({
                ...batch,
                medicineId: medicine._id,
                medicineName: medicine.name,
                category: medicine.category
            }))
        );
    }, [medicines]);

    // Calculate total stock
    const totalStock = allBatches.reduce(
        (total, batch) => total + Number(batch.quantity || 0),
        0
    );

    // Calculate expired batches
    const expiredBatches = allBatches.filter((batch) => {
        const expiryKey = getDateKey(batch.expiryDate);

        return expiryKey !== null && expiryKey < today;
    });

    // Filter batches
    const filteredBatches = allBatches.filter((batch) => {
        const matchesSearch =
            `${batch.medicineName} ${batch.batchNumber} ${batch.category}`
                .toLowerCase()
                .includes(search.toLowerCase());

        const expiryKey = getDateKey(batch.expiryDate);

        const daysRemaining =
            expiryKey === null
                ? null
                : Math.round((expiryKey - today) / DAY_MS);

        let matchesFilter = true;

        if (filter === "expiring") {
            matchesFilter =
                daysRemaining !== null &&
                daysRemaining >= 0 &&
                daysRemaining <= 30;
        } else if (filter === "expired") {
            matchesFilter =
                daysRemaining !== null && daysRemaining < 0;
        } else if (filter === "available") {
            matchesFilter =
                daysRemaining !== null &&
                daysRemaining >= 0 &&
                Number(batch.quantity) > 0;
        }

        return matchesSearch && matchesFilter;
    });

    // Get expiry status
    const getExpiryStatus = (date) => {
        const expiryKey = getDateKey(date);

        if (expiryKey === null) {
            return {
                label: "Unknown",
                className: "unknown"
            };
        }

        const daysRemaining = Math.round(
            (expiryKey - today) / DAY_MS
        );

        if (daysRemaining < 0) {
            return {
                label: "Expired",
                className: "expired"
            };
        }

        if (daysRemaining <= 30) {
            return {
                label: "Expiring Soon",
                className: "expiring"
            };
        }

        return {
            label: "Good",
            className: "good"
        };
    };

    return (
        <div className="admin-inventory">
            {/* Heading */}
            <div className="admin-inventory-heading">
                <div>
                    <h1>Inventory Management</h1>
                    <p>
                        Monitor medicine stock, batches and expiry dates.
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-inventory-add-btn"
                    onClick={openAddForm}
                    disabled={medicines.length === 0}
                >
                    <Plus size={18} />
                    Add New Batch
                </button>
            </div>

            {/* Alerts */}
            {success && (
                <div className="admin-inventory-success">
                    {success}
                </div>
            )}

            {error && !showForm && (
                <div className="admin-inventory-error">
                    <AlertTriangle size={17} />
                    {error}
                </div>
            )}

            {/* Statistics */}
            <div className="admin-inventory-stats">
                <div className="admin-inventory-stat-card">
                    <div className="inventory-stat-icon stock">
                        <Boxes size={22} />
                    </div>
                    <div>
                        <span>Total Stock</span>
                        <strong>{totalStock}</strong>
                        <small>Units across all batches</small>
                    </div>
                </div>

                <div className="admin-inventory-stat-card">
                    <div className="inventory-stat-icon batches">
                        <Package size={22} />
                    </div>
                    <div>
                        <span>Total Batches</span>
                        <strong>{allBatches.length}</strong>
                        <small>Registered batches</small>
                    </div>
                </div>

                <div className="admin-inventory-stat-card">
                    <div className="inventory-stat-icon warning">
                        <CalendarClock size={22} />
                    </div>
                    <div>
                        <span>Expiring Soon</span>
                        <strong>{expiringBatches.length}</strong>
                        <small>Within 30 days</small>
                    </div>
                </div>

                <div className="admin-inventory-stat-card">
                    <div className="inventory-stat-icon danger">
                        <AlertTriangle size={22} />
                    </div>
                    <div>
                        <span>Expired Batches</span>
                        <strong>{expiredBatches.length}</strong>
                        <small>Past expiry date</small>
                    </div>
                </div>
            </div>

                        {/* Expiry Alerts */}
            <div className="admin-expiry-card">
                <div className="admin-expiry-heading">
                    <div>
                        <h2>
                            <AlertTriangle size={19} />
                            Expiry Alerts
                        </h2>
                        <p>
                            Batches approaching their expiry date.
                        </p>
                    </div>
                </div>

                {loading ? (
                    <p className="admin-inventory-empty">
                        Loading expiry information...
                    </p>
                ) : expiringBatches.length === 0 ? (
                    <div className="admin-expiry-empty">
                        <Package size={25} />
                        <span>No batches expiring within 30 days.</span>
                    </div>
                ) : (
                    <div className="admin-expiry-list">
                        {expiringBatches.map((batch, index) => (
                            <div
                                className="admin-expiry-item"
                                key={`${batch.batchNumber}-${index}`}
                            >
                                <div>
                                    <strong>{batch.medicineName}</strong>
                                    <span>
                                        Batch: {batch.batchNumber}
                                    </span>
                                </div>

                                <div className="admin-expiry-meta">
                                    <span>
                                        {batch.quantity} units
                                    </span>
                                    <strong>
                                        {formatExpiryDate(batch.expiryDate)}
                                    </strong>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Batch Form */}
            {showForm && (
                <div className="admin-inventory-form-card">
                    <div className="admin-inventory-form-heading">
                        <div>
                            <h2>
                                {editingBatch
                                    ? "Update Batch"
                                    : "Add New Batch"}
                            </h2>
                            <p>
                                Enter the batch information below.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={closeForm}
                            className="admin-inventory-close-btn"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {error && (
                        <div className="admin-inventory-error">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="admin-inventory-form-grid">
                            {!editingBatch && (
                                <>
                                    <div className="admin-inventory-field">
                                        <label>Medicine *</label>
                                        <select
                                            name="medicineId"
                                            value={form.medicineId}
                                            onChange={handleChange}
                                            required
                                        >
                                            <option value="">
                                                Select medicine
                                            </option>

                                            {medicines.map((medicine) => (
                                                <option
                                                    key={medicine._id}
                                                    value={medicine._id}
                                                >
                                                    {medicine.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="admin-inventory-field">
                                        <label>Batch Number *</label>
                                        <input
                                            name="batchNumber"
                                            value={form.batchNumber}
                                            onChange={handleChange}
                                            placeholder="Enter batch number"
                                            required
                                        />
                                    </div>
                                </>
                            )}

                            {editingBatch && (
                                <div className="admin-inventory-field">
                                    <label>Medicine</label>
                                    <input
                                        value={editingBatch.medicineName}
                                        disabled
                                    />
                                </div>
                            )}

                            {editingBatch && (
                                <div className="admin-inventory-field">
                                    <label>Batch Number</label>
                                    <input
                                        value={editingBatch.batchNumber}
                                        disabled
                                    />
                                </div>
                            )}

                            <div className="admin-inventory-field">
                                <label>Quantity *</label>
                                <input
                                    type="number"
                                    name="quantity"
                                    value={form.quantity}
                                    onChange={handleChange}
                                    min="0"
                                    step="1"
                                    placeholder="Enter quantity"
                                    required
                                />
                            </div>

                            <div className="admin-inventory-field">
                                <label>Expiry Date *</label>
                                <input
                                    type="date"
                                    name="expiryDate"
                                    value={form.expiryDate}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="admin-inventory-form-actions">
                            <button
                                type="button"
                                className="admin-inventory-cancel-btn"
                                onClick={closeForm}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="admin-inventory-save-btn"
                                disabled={saving}
                            >
                                {saving
                                    ? "Saving..."
                                    : editingBatch
                                        ? "Update Batch"
                                        : "Add Batch"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Inventory Table */}
            <div className="admin-inventory-table-card">
                <div className="admin-inventory-table-heading">
                    <div>
                        <h2>Medicine Batches</h2>
                        <p>
                            View and manage all registered medicine batches.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="admin-inventory-refresh-btn"
                        onClick={fetchInventory}
                        disabled={loading}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>
                </div>

                {/* Search and Filters */}
                <div className="admin-inventory-toolbar">
                    <div className="admin-inventory-search">
                        <Search size={18} />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search medicine or batch..."
                        />
                    </div>

                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="admin-inventory-filter"
                    >
                        <option value="all">All Batches</option>
                        <option value="available">Available Stock</option>
                        <option value="expiring">Expiring Soon</option>
                        <option value="expired">Expired</option>
                    </select>
                </div>

                <div className="admin-inventory-table-wrapper">
                    <table className="admin-inventory-table">
                        <thead>
                            <tr>
                                <th>Medicine</th>
                                <th>Batch Number</th>
                                <th>Quantity</th>
                                <th>Expiry Date</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="admin-inventory-empty"
                                    >
                                        Loading inventory...
                                    </td>
                                </tr>
                            ) : filteredBatches.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="admin-inventory-empty"
                                    >
                                        No batches found.
                                    </td>
                                </tr>
                            ) : (
                                filteredBatches.map((batch) => {
                                    const status = getExpiryStatus(
                                        batch.expiryDate
                                    );

                                    return (
                                        <tr
                                            key={`${batch.medicineId}-${batch._id}`}
                                        >
                                            <td>
                                                <strong>
                                                    {batch.medicineName}
                                                </strong>
                                                <small className="inventory-category">
                                                    {batch.category}
                                                </small>
                                            </td>

                                            <td>{batch.batchNumber}</td>

                                            <td>
                                                <span className="inventory-quantity">
                                                    {batch.quantity}
                                                </span>
                                            </td>

                                            <td>
                                                {formatExpiryDate(batch.expiryDate)}
                                            </td>

                                            <td>
                                                <span
                                                    className={`inventory-status ${status.className}`}
                                                >
                                                    {status.label}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="inventory-actions">
                                                    <button
                                                        type="button"
                                                        className="inventory-edit-btn"
                                                        title="Edit batch"
                                                        onClick={() =>
                                                            openEditForm(
                                                                medicines.find(
                                                                    (medicine) =>
                                                                        medicine._id === batch.medicineId
                                                                ),
                                                                batch
                                                            )
                                                        }
                                                    >
                                                        <Pencil size={16} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="inventory-delete-btn"
                                                        title="Delete batch"
                                                        onClick={() =>
                                                            handleDelete(
                                                                medicines.find(
                                                                    (medicine) =>
                                                                        medicine._id === batch.medicineId
                                                                ),
                                                                batch
                                                            )
                                                        }
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default AdminInventory;