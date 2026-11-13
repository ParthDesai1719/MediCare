
import React from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
    HeartPulse,
    LayoutDashboard,
    Users,
    Pill,
    Package,
    ShoppingBag,
    UserPlus,
    LogOut
} from "lucide-react";

function AdminSidebar() {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/login", { replace: true });
    };

    const navigationItems = [
        {
            label: "Dashboard",
            path: "/admin/dashboard",
            icon: LayoutDashboard
        },
        {
            label: "Users",
            path: "/admin/users",
            icon: Users
        },
        {
            label: "Medicines",
            path: "/admin/medicines",
            icon: Pill
        },
        {
            label: "Inventory",
            path: "/admin/inventory",
            icon: Package
        },
        {
            label: "Orders",
            path: "/admin/orders",
            icon: ShoppingBag
        },
        {
            label: "Pharmacists",
            path: "/admin/pharmacists",
            icon: UserPlus
        }
    ];

    return (
        <aside className="admin-sidebar">
            <div className="admin-sidebar-brand">
                <HeartPulse size={29} />
                <span>MediCare</span>
            </div>

            <div className="admin-sidebar-label">
                ADMINISTRATION
            </div>

            <nav className="admin-sidebar-nav">
                {navigationItems.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                `admin-nav-link ${isActive ? "active" : ""}`
                            }
                        >
                            <Icon size={19} />
                            <span>{item.label}</span>
                        </NavLink>
                    );
                })}
            </nav>

            <div className="admin-sidebar-bottom">
                <button
                    type="button"
                    className="admin-logout-btn"
                    onClick={handleLogout}
                >
                    <LogOut size={19} />
                    <span>Logout</span>
                </button>
            </div>
        </aside>
    );
}

export default AdminSidebar;
