
import React from "react";
import { Outlet } from "react-router-dom";
import { Bell, UserRound } from "lucide-react";

import PharmacistSidebar from "./PharmacistSidebar";
import "../../styles/pharmacist/PharmacistLayout.css";

function PharmacistLayout() {
    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }

    return (
        <div className="pharmacist-layout">
            <PharmacistSidebar />

            <div className="pharmacist-main">
                <header className="pharmacist-topbar">
                    <div className="pharmacist-topbar-heading">
                        <h2>Pharmacist Portal</h2>
                        <p>Manage prescriptions and medicine orders</p>
                    </div>

                    <div className="pharmacist-topbar-actions">
                        <button
                            type="button"
                            className="pharmacist-notification-btn"
                            aria-label="Notifications"
                        >
                            <Bell size={20} />
                        </button>

                        <div className="pharmacist-user">
                            <div className="pharmacist-user-avatar">
                                <UserRound size={19} />
                            </div>

                            <div>
                                <strong>
                                    {user?.name || "Pharmacist"}
                                </strong>
                                <span>Pharmacist</span>
                            </div>
                        </div>
                    </div>
                </header>

                <main className="pharmacist-page-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default PharmacistLayout;
