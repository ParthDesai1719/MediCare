
import React from "react";
import { Outlet } from "react-router-dom";
import { Bell, UserRound } from "lucide-react";

import AdminSidebar from "./AdminSidebar";
import "../../styles/admin/AdminLayout.css";

function AdminLayout() {
    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }

    return (
        <div className="admin-layout">
            <AdminSidebar />

            <div className="admin-main">
                <header className="admin-topbar">
                    <div className="admin-topbar-heading">
                        <h2>Admin Portal</h2>
                        <p>Manage users, medicines and pharmacy operations</p>
                    </div>

                    <div className="admin-topbar-actions">
                        <button
                            type="button"
                            className="admin-notification-btn"
                            aria-label="Notifications"
                        >
                            <Bell size={20} />
                        </button>

                        <div className="admin-user">
                            <div className="admin-user-avatar">
                                <UserRound size={19} />
                            </div>

                            <div>
                                <strong>{user?.name || "Administrator"}</strong>
                                <span>Administrator</span>
                            </div>
                        </div>
                    </div>
                </header>

                <main className="admin-page-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default AdminLayout;
