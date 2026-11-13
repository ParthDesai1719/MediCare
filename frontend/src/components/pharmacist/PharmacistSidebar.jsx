
import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
    HeartPulse,
    LayoutDashboard,
    FileClock,
    ShoppingBag,
    LogOut
} from "lucide-react";

function PharmacistSidebar() {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
    };

    const navigationItems = [
        {
            label: "Dashboard",
            path: "/pharmacist/dashboard",
            icon: LayoutDashboard
        },
        {
            label: "Prescriptions",
            path: "/pharmacist/prescriptions",
            icon: FileClock
        },
        {
            label: "Orders",
            path: "/pharmacist/orders",
            icon: ShoppingBag
        }
    ];

    return (
        <aside className="pharmacist-sidebar">
            <div className="pharmacist-sidebar-brand">
                <HeartPulse size={29} />
                <span>MediCare</span>
            </div>

            <div className="pharmacist-sidebar-label">
                PHARMACIST PORTAL
            </div>

            <nav className="pharmacist-sidebar-nav">
                {navigationItems.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                `pharmacist-nav-link ${isActive ? "active" : ""}`
                            }
                        >
                            <Icon size={19} />
                            <span>{item.label}</span>
                        </NavLink>
                    );
                })}
            </nav>

            <div className="pharmacist-sidebar-bottom">
                <button
                    type="button"
                    className="pharmacist-logout-btn"
                    onClick={handleLogout}
                >
                    <LogOut size={19} />
                    <span>Logout</span>
                </button>
            </div>
        </aside>
    );
}

export default PharmacistSidebar;
