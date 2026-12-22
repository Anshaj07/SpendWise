import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
    Wallet,
    LayoutDashboard,
    ArrowLeftRight,
    Layers,
    Target,
    Settings,
    LogOut,
    Menu,
    X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./Layout.css";

const navigation = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Transactions", path: "/transactions", icon: ArrowLeftRight },
    { name: "Categories", path: "/categories", icon: Layers },
    { name: "Budgets", path: "/budgets", icon: Target },
    { name: "Settings", path: "/settings", icon: Settings },
];

export default function Layout() {
    const { user, logout } = useAuth();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const displayName = user.first_name || user.username;
    const initial = displayName.charAt(0).toUpperCase();

    return (
        <div className="app-layout">
            {sidebarOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
                <div className="sidebar-brand">
                    <Wallet size={28} />
                    <span>SpendWise</span>

                    <button
                        className="mobile-close icon-button"
                        aria-label="Close navigation"
                        onClick={() => setSidebarOpen(false)}
                    >
                        <X size={22} />
                    </button>
                </div>

                <div className="sidebar-label">WORKSPACE</div>

                <nav className="sidebar-nav">
                    {navigation.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/"}
                            className={({ isActive }) =>
                                `nav-item ${isActive ? "nav-active" : ""}`
                            }
                            onClick={() => setSidebarOpen(false)}
                        >
                            <item.icon size={20} />
                            <span>{item.name}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-bottom">
                    <div className="sidebar-profile">
                        <div className="profile-avatar">
                            {initial}
                        </div>

                        <div className="profile-info">
                            <strong>{displayName}</strong>
                            <span>{user.email}</span>
                        </div>
                    </div>

                    <button className="logout-button" onClick={logout}>
                        <LogOut size={19} />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            <div className="main-area">
                <header className="topbar">
                    <div className="topbar-left">
                        <button
                            className="mobile-menu icon-button"
                            aria-label="Open navigation"
                            onClick={() => setSidebarOpen(true)}
                        >
                            <Menu size={24} />
                        </button>

                        <span className="topbar-title">
                            Personal Finance
                        </span>
                    </div>

                    <div className="topbar-right">
                        <span className="topbar-date">
                            {new Date().toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                            })}
                        </span>

                        <div className="profile-avatar">
                            {initial}
                        </div>
                    </div>
                </header>

                <main className="page-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}