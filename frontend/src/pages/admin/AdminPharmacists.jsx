
import React, { useEffect, useMemo, useState } from "react";
import {
    Search,
    Plus,
    RefreshCw,
    UserRound,
    Mail,
    ShieldCheck,
    X,
    Eye,
    EyeOff,
    CheckCircle,
    AlertCircle,
    Copy
} from "lucide-react";

import API from "../../services/api";
import "../../styles/admin/AdminPharmacists.css";

const initialForm = {
    name: "",
    email: "",
    password: ""
};

function AdminPharmacists() {
    const [pharmacists, setPharmacists] = useState([]);
    const [search, setSearch] = useState("");

    const [form, setForm] = useState(initialForm);
    const [showForm, setShowForm] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Fetch pharmacist accounts
    const fetchPharmacists = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/admin/users");

            const users = response.data.users || [];

            setPharmacists(
                users.filter((user) => user.role === "pharmacist")
            );

        } catch (err) {
            console.error("Pharmacist fetch error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load pharmacist accounts."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPharmacists();
    }, []);

    // Handle form inputs
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // Open create form
    const openForm = () => {
        setForm(initialForm);
        setError("");
        setSuccess("");
        setShowPassword(false);
        setShowForm(true);
    };

    // Close form
    const closeForm = () => {
        setShowForm(false);
        setForm(initialForm);
        setShowPassword(false);
        setError("");
    };

    // Create pharmacist account
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        const name = form.name.trim();
        const email = form.email.trim().toLowerCase();
        const password = form.password;

        if (!name || !email || !password) {
            setError("Please fill in all required fields.");
            return;
        }

        if (password.length < 6) {
            setError("Password must contain at least 6 characters.");
            return;
        }

        try {
            setSaving(true);

            await API.post("/admin/create-pharmacist", {
                name,
                email,
                password
            });

            closeForm();

            await fetchPharmacists();

            setSuccess("Pharmacist account created successfully.");

        } catch (err) {
            console.error("Create pharmacist error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to create pharmacist account."
            );
        } finally {
            setSaving(false);
        }
    };

    // Search pharmacists
    const filteredPharmacists = useMemo(() => {
        return pharmacists.filter((pharmacist) =>
            `${pharmacist.name} ${pharmacist.email}`
                .toLowerCase()
                .includes(search.toLowerCase())
        );
    }, [pharmacists, search]);

    // Copy email
    const copyEmail = async (email) => {
        try {
            await navigator.clipboard.writeText(email);
            setSuccess("Email address copied.");
        } catch {
            setError("Unable to copy email address.");
        }
    };

    // Format account creation date
    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    return (
        <div className="admin-pharmacists">

            {/* Heading */}
            <div className="admin-pharmacists-heading">
                <div>
                    <h1>Pharmacist Management</h1>
                    <p>
                        Create and view pharmacist accounts for your pharmacy.
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-pharmacist-add-btn"
                    onClick={openForm}
                >
                    <Plus size={18} />
                    Add Pharmacist
                </button>
            </div>

            {/* Notifications */}
            {success && (
                <div className="admin-pharmacist-success">
                    <CheckCircle size={17} />
                    {success}
                </div>
            )}

            {error && !showForm && (
                <div className="admin-pharmacist-error">
                    <AlertCircle size={17} />
                    {error}
                </div>
            )}

            {/* Statistics */}
            <div className="admin-pharmacist-stats">

                <div className="admin-pharmacist-stat-card">
                    <div className="admin-pharmacist-stat-icon">
                        <UserRound size={23} />
                    </div>

                    <div>
                        <span>Total Pharmacists</span>
                        <strong>{pharmacists.length}</strong>
                        <small>Registered pharmacist accounts</small>
                    </div>
                </div>

                <div className="admin-pharmacist-stat-card">
                    <div className="admin-pharmacist-stat-icon secondary">
                        <ShieldCheck size={23} />
                    </div>

                    <div>
                        <span>Account Role</span>
                        <strong>Pharmacist</strong>
                        <small>Restricted pharmacist access</small>
                    </div>
                </div>

            </div>

            {/* Create Pharmacist Form */}
            {showForm && (
                <div className="admin-pharmacist-form-card">

                    <div className="admin-pharmacist-form-heading">
                        <div>
                            <h2>Create Pharmacist Account</h2>
                            <p>
                                Enter the details for the new pharmacist.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="admin-pharmacist-close-btn"
                            onClick={closeForm}
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {error && (
                        <div className="admin-pharmacist-error">
                            <AlertCircle size={17} />
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>

                        <div className="admin-pharmacist-form-grid">

                            <div className="admin-pharmacist-field">
                                <label>Full Name *</label>

                                <div className="admin-pharmacist-input">
                                    <UserRound size={17} />

                                    <input
                                        type="text"
                                        name="name"
                                        value={form.name}
                                        onChange={handleChange}
                                        placeholder="Enter pharmacist name"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="admin-pharmacist-field">
                                <label>Email Address *</label>

                                <div className="admin-pharmacist-input">
                                    <Mail size={17} />

                                    <input
                                        type="email"
                                        name="email"
                                        value={form.email}
                                        onChange={handleChange}
                                        placeholder="pharmacist@example.com"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="admin-pharmacist-field">
                                <label>Password *</label>

                                <div className="admin-pharmacist-input">
                                    <ShieldCheck size={17} />

                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        value={form.password}
                                        onChange={handleChange}
                                        placeholder="Create a password"
                                        minLength={6}
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="admin-pharmacist-password-toggle"
                                        onClick={() =>
                                            setShowPassword((prev) => !prev)
                                        }
                                        aria-label={
                                            showPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                    >
                                        {showPassword
                                            ? <EyeOff size={17} />
                                            : <Eye size={17} />}
                                    </button>
                                </div>

                                <small>
                                    Use at least 6 characters.
                                </small>
                            </div>

                            <div className="admin-pharmacist-role-info">
                                <ShieldCheck size={20} />

                                <div>
                                    <strong>Assigned Role: Pharmacist</strong>
                                    <span>
                                        The account will receive pharmacist
                                        portal permissions.
                                    </span>
                                </div>
                            </div>

                        </div>

                        <div className="admin-pharmacist-form-actions">

                            <button
                                type="button"
                                className="admin-pharmacist-cancel-btn"
                                onClick={closeForm}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="admin-pharmacist-save-btn"
                                disabled={saving}
                            >
                                {saving
                                    ? "Creating Account..."
                                    : "Create Pharmacist"}
                            </button>

                        </div>

                    </form>
                </div>
            )}

            {/* Pharmacist List */}
            <div className="admin-pharmacist-list-card">

                <div className="admin-pharmacist-list-heading">
                    <div>
                        <h2>Registered Pharmacists</h2>
                        <p>
                            View all pharmacist accounts in MediCare.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="admin-pharmacist-refresh-btn"
                        onClick={fetchPharmacists}
                        disabled={loading}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>
                </div>

                {/* Search */}
                <div className="admin-pharmacist-toolbar">

                    <div className="admin-pharmacist-search">
                        <Search size={18} />

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by name or email..."
                        />
                    </div>

                </div>

                {/* Pharmacist Table */}
                <div className="admin-pharmacist-table-wrapper">

                    <table className="admin-pharmacist-table">

                        <thead>
                            <tr>
                                <th>Pharmacist</th>
                                <th>Email Address</th>
                                <th>Role</th>
                                <th>Account Created</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (
                                <tr>
                                    <td
                                        colSpan="5"
                                        className="admin-pharmacist-empty"
                                    >
                                        Loading pharmacist accounts...
                                    </td>
                                </tr>
                            ) : filteredPharmacists.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="5"
                                        className="admin-pharmacist-empty"
                                    >
                                        {search
                                            ? "No matching pharmacists found."
                                            : "No pharmacist accounts registered yet."}
                                    </td>
                                </tr>
                            ) : (
                                filteredPharmacists.map((pharmacist) => (

                                    <tr key={pharmacist._id}>

                                        <td>
                                            <div className="admin-pharmacist-user">
                                                <div className="admin-pharmacist-avatar">
                                                    {pharmacist.name
                                                        ?.charAt(0)
                                                        .toUpperCase() || "P"}
                                                </div>

                                                <strong>
                                                    {pharmacist.name}
                                                </strong>
                                            </div>
                                        </td>

                                        <td>{pharmacist.email}</td>

                                        <td>
                                            <span className="admin-pharmacist-role-badge">
                                                <ShieldCheck size={13} />
                                                Pharmacist
                                            </span>
                                        </td>

                                        <td>
                                            {formatDate(pharmacist.createdAt)}
                                        </td>

                                        <td>
                                            <button
                                                type="button"
                                                className="admin-pharmacist-copy-btn"
                                                title="Copy email"
                                                onClick={() =>
                                                    copyEmail(pharmacist.email)
                                                }
                                            >
                                                <Copy size={15} />
                                                Copy Email
                                            </button>
                                        </td>

                                    </tr>

                                ))
                            )}

                        </tbody>

                    </table>

                </div>

                <div className="admin-pharmacist-table-footer">
                    Showing {filteredPharmacists.length} of {pharmacists.length} pharmacists
                </div>

            </div>

        </div>
    );
}

export default AdminPharmacists;
