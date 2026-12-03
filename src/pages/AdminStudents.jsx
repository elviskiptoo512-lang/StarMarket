
import { useEffect, useState } from "react";
import {
    Search,
    Users,
    UserCheck,
    UserX,
    Trash2,
    RefreshCw,
} from "lucide-react";
import api from "../services/api";
import "./AdminStudents.css";

function AdminStudents() {
    const [students, setStudents] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionLoading, setActionLoading] = useState("");

    const fetchStudents = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/admin/students", {
                params: { search },
            });

            setStudents(response.data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load students."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const delay = setTimeout(() => {
            fetchStudents();
        }, 300);

        return () => clearTimeout(delay);
    }, [search]);

    const handleSuspend = async (student) => {
        const reason = window.prompt(
            `Enter the reason for suspending ${student.name}:`
        );

        if (!reason || !reason.trim()) return;

        try {
            setActionLoading(student._id);

            await api.patch(
                `/admin/students/${student._id}/suspend`,
                { reason: reason.trim() }
            );

            await fetchStudents();
            alert("Student account suspended successfully.");
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Failed to suspend student."
            );
        } finally {
            setActionLoading("");
        }
    };

    const handleActivate = async (student) => {
        if (!window.confirm(
            `Reactivate ${student.name}'s account?`
        )) return;

        try {
            setActionLoading(student._id);

            await api.patch(
                `/admin/students/${student._id}/activate`
            );

            await fetchStudents();
            alert("Student account reactivated successfully.");
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Failed to reactivate student."
            );
        } finally {
            setActionLoading("");
        }
    };

    const handleDelete = async (student) => {
        const confirmed = window.confirm(
            `Permanently delete ${student.name}'s account and all their marketplace listings? This action cannot be undone.`
        );

        if (!confirmed) return;

        try {
            setActionLoading(student._id);

            await api.delete(
                `/admin/students/${student._id}`
            );

            await fetchStudents();
            alert("Student account deleted successfully.");
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Failed to delete student."
            );
        } finally {
            setActionLoading("");
        }
    };

    return (
        <div className="admin-students-page">
            <div className="students-header">
                <div>
                    <h1>Student Management</h1>
                    <p>Manage registered Daystar University students.</p>
                </div>

                <button
                    className="refresh-btn"
                    onClick={fetchStudents}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            <div className="students-summary">
                <div className="summary-icon">
                    <Users size={25} />
                </div>

                <div>
                    <h2>{students.length}</h2>
                    <p>Students displayed</p>
                </div>
            </div>

            <div className="students-search">
                <Search size={20} />

                <input
                    type="text"
                    placeholder="Search by student name or email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {error && (
                <div className="students-error">
                    {error}
                </div>
            )}

            <div className="students-table-container">
                {loading ? (
                    <p className="students-message">
                        Loading students...
                    </p>
                ) : students.length === 0 ? (
                    <p className="students-message">
                        No students found.
                    </p>
                ) : (
                    <table className="students-table">
                        <thead>
                            <tr>
                                <th>Student</th>
                                <th>Email</th>
                                <th>Phone</th>
                                <th>Location</th>
                                <th>Status</th>
                                <th>Registered</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {students.map((student) => (
                                <tr key={student._id}>
                                    <td>
                                        <div className="student-name-cell">
                                            <img
                                                src={
                                                    student.profileImage ||
                                                    `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}&background=003b73&color=fff`
                                                }
                                                alt={student.name}
                                            />

                                            <span>{student.name}</span>
                                        </div>
                                    </td>

                                    <td>{student.email}</td>
                                    <td>{student.phone || "—"}</td>
                                    <td>{student.location || "—"}</td>

                                    <td>
                                        <span className={
                                            student.isSuspended
                                                ? "student-status suspended"
                                                : "student-status active"
                                        }>
                                            {student.isSuspended
                                                ? "Suspended"
                                                : "Active"}
                                        </span>

                                        {student.isSuspended &&
                                            student.suspensionReason && (
                                                <p className="suspension-reason">
                                                    {student.suspensionReason}
                                                </p>
                                            )}
                                    </td>

                                    <td>
                                        {new Date(
                                            student.createdAt
                                        ).toLocaleDateString()}
                                    </td>

                                    <td>
                                        <div className="student-actions">
                                            {student.isSuspended ? (
                                                <button
                                                    className="activate-btn"
                                                    title="Reactivate student"
                                                    disabled={actionLoading === student._id}
                                                    onClick={() => handleActivate(student)}
                                                >
                                                    <UserCheck size={17} />
                                                </button>
                                            ) : (
                                                <button
                                                    className="suspend-btn"
                                                    title="Suspend student"
                                                    disabled={actionLoading === student._id}
                                                    onClick={() => handleSuspend(student)}
                                                >
                                                    <UserX size={17} />
                                                </button>
                                            )}

                                            <button
                                                className="delete-student-btn"
                                                title="Delete student"
                                                disabled={actionLoading === student._id}
                                                onClick={() => handleDelete(student)}
                                            >
                                                <Trash2 size={17} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}

export default AdminStudents;
