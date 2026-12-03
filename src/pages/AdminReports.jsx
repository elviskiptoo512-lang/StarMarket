
import { useState } from "react";
import {
    FileText,
    Download,
    Users,
    Package,
    BarChart3,
    CheckCircle,
    AlertCircle,
} from "lucide-react";
import api from "../services/api";
import "./AdminReports.css";

function AdminReports() {
    const [loading, setLoading] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const reports = [
        {
            title: "Student Report",
            description: "Registered students, contact details, registration dates and account statuses.",
            endpoint: "/admin/reports/students",
            filename: "StarMarket-Students-Report.pdf",
            icon: Users,
        },
        {
            title: "Listings Report",
            description: "Marketplace products, categories, prices, sellers and listing statuses.",
            endpoint: "/admin/reports/listings",
            filename: "StarMarket-Listings-Report.pdf",
            icon: Package,
        },
        {
            title: "Marketplace Summary",
            description: "An overview of registered students and marketplace listing statistics.",
            endpoint: "/admin/reports/summary",
            filename: "StarMarket-Marketplace-Summary.pdf",
            icon: BarChart3,
        },
    ];

    const downloadReport = async (report) => {
        try {
            setLoading(report.title);
            setMessage("");
            setError("");

            const response = await api.get(report.endpoint, {
                responseType: "blob",
            });

            const fileURL = window.URL.createObjectURL(
                new Blob([response.data], { type: "application/pdf" })
            );

            const link = document.createElement("a");
            link.href = fileURL;
            link.download = report.filename;

            document.body.appendChild(link);
            link.click();
            link.remove();

            window.URL.revokeObjectURL(fileURL);

            setMessage(`${report.title} downloaded successfully.`);
        } catch (err) {
            console.error("Report download error:", err);
            setError(`Failed to download ${report.title}. Please try again.`);
        } finally {
            setLoading("");
        }
    };

    return (
        <div className="admin-reports-page">
            <div className="admin-reports-header">
                <div>
                    <span className="admin-reports-label">
                        ADMINISTRATION
                    </span>
                    <h1>PDF Reports</h1>
                    <p>
                        Generate and download reports about the StarMarket
                        community and marketplace.
                    </p>
                </div>

                <div className="admin-reports-header-icon">
                    <FileText size={32} />
                </div>
            </div>

            {message && (
                <div className="report-message success">
                    <CheckCircle size={18} />
                    {message}
                </div>
            )}

            {error && (
                <div className="report-message error">
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}

            <div className="admin-reports-grid">
                {reports.map((report) => {
                    const Icon = report.icon;

                    return (
                        <div className="admin-report-card" key={report.title}>
                            <div className="admin-report-icon">
                                <Icon size={27} />
                            </div>

                            <h2>{report.title}</h2>

                            <p>{report.description}</p>

                            <button
                                className="admin-report-download"
                                onClick={() => downloadReport(report)}
                                disabled={Boolean(loading)}
                            >
                                <Download size={18} />

                                {loading === report.title
                                    ? "Generating PDF..."
                                    : "Download PDF"}
                            </button>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default AdminReports;
