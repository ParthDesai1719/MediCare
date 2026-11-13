
import React, { useEffect, useState } from "react";
import { Search, RefreshCw, Users, Mail, Shield } from "lucide-react";

import API from "../../services/api";
import "../../styles/admin/AdminUsers.css";

function AdminUsers() {
    const [users, setUsers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchUsers = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/admin/users");
            setUsers(response.data.users || []);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load users.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const filteredUsers = users.filter((user) =>
        `${user.name} ${user.email} ${user.role}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    return (
        <div className="admin-users">
            <div className="admin-users-heading">
                <div>
                    <h1>User Management</h1>
                    <p>View and manage registered MediCare accounts.</p>
                </div>

                <button
                    className="admin-users-refresh"
                    onClick={fetchUsers}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            <div className="admin-users-summary">
                <Users size={22} />
                <div>
                    <strong>{users.length}</strong>
                    <span>Total registered users and accounts</span>
                </div>
            </div>

            <div className="admin-users-toolbar">
                <div className="admin-users-search">
                    <Search size={19} />
                    <input
                        type="text"
                        placeholder="Search by name, email or role..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            {error && <div className="admin-users-error">{error}</div>}

            <div className="admin-users-table-wrapper">
                <table className="admin-users-table">
                    <thead>
                        <tr>
                            <th>User</th>
                            <th>Email Address</th>
                            <th>Role</th>
                            <th>Account ID</th>
                        </tr>
                    </thead>

                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="4" className="admin-users-empty">
                                    Loading users...
                                </td>
                            </tr>
                        ) : filteredUsers.length === 0 ? (
                            <tr>
                                <td colSpan="4" className="admin-users-empty">
                                    No users found.
                                </td>
                            </tr>
                        ) : (
                            filteredUsers.map((user) => (
                                <tr key={user._id}>
                                    <td>
                                        <div className="admin-user-name">
                                            <div className="admin-user-table-avatar">
                                                <Users size={17} />
                                            </div>
                                            <strong>{user.name}</strong>
                                        </div>
                                    </td>

                                    <td>
                                        <span className="admin-user-email">
                                            <Mail size={15} />
                                            {user.email}
                                        </span>
                                    </td>

                                    <td>
                                        <span className={`admin-role-badge ${user.role}`}>
                                            <Shield size={13} />
                                            {user.role}
                                        </span>
                                    </td>

                                    <td className="admin-user-id">
                                        {user._id}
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

export default AdminUsers;
