
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    Package,
    ShoppingBag,
    CheckCircle,
    Clock,
    TrendingUp,
    FileText,
    Loader,
} from "lucide-react";
import api from "../services/api";
import "./AdminDashboard.css";

function AdminDashboard() {
    const [stats, setStats] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await api.get("/admin/stats");
                setStats(response.data);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load dashboard statistics."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    const statCards = stats
        ? [
            {
                title: "Total Students",
                value: stats.totalStudents,
                icon: Users,
            },
            {
                title: "Total Listings",
                value: stats.totalListings,
                icon: Package,
            },
            {
                title: "Available Listings",
                value: stats.availableListings,
                icon: ShoppingBag,
            },
            {
                title: "Reserved Listings",
                value: stats.reservedListings,
                icon: Clock,
            },
            {
                title: "Sold Listings",
                value: stats.soldListings,
                icon: CheckCircle,
            },
        ]
        : [];

    return (
        <main className="admin-dashboard">
            <aside className="admin-sidebar">
                <div className="admin-brand">
                    ★ StarMarket
                    <span>ADMIN PANEL</span>
                </div>

                <nav className="admin-nav">
                    <Link to="/admin" className="active">
                        <LayoutDashboard size={19} />
                        Overview
                    </Link>

                    <Link to="/admin/students">
                        <Users size={19} />
                        Students
                    </Link>

                    <Link to="/admin/listings">
                        <Package size={19} />
                        Listings
                    </Link>

                    <Link to="/admin/reports">
                        <FileText size={19} />
                        PDF Reports
                    </Link>
                </nav>
            </aside>

            <section className="admin-main">
                <header className="admin-header">
                    <div>
                        <h1>Admin Dashboard</h1>
                        <p>Manage your Daystar student marketplace.</p>
                    </div>

                    <span className="admin-role">Administrator</span>
                </header>

                {loading ? (
                    <p className="admin-message">
                        <Loader size={18} /> Loading dashboard...
                    </p>
                ) : error ? (
                    <p className="admin-error">{error}</p>
                ) : (
                    <>
                        <div className="admin-welcome">
                            <div>
                                <h2>Marketplace Overview</h2>
                                <p>
                                    Here's what's happening on StarMarket.
                                </p>
                            </div>
                            <TrendingUp size={35} />
                        </div>

                        <div className="admin-stats-grid">
                            {statCards.map((card) => {
                                const Icon = card.icon;

                                return (
                                    <div className="admin-stat-card" key={card.title}>
                                        <div className="admin-stat-icon">
                                            <Icon size={23} />
                                        </div>
                                        <p>{card.title}</p>
                                        <h2>{card.value}</h2>
                                    </div>
                                );
                            })}
                        </div>

                        <section className="admin-info-section">
                            <h2>Quick Management</h2>
                            <p>
                                Use the sidebar to manage students, listings
                                and downloadable reports.
                            </p>
                        </section>
                    </>
                )}
            </section>
        </main>
    );
}

export default AdminDashboard;
