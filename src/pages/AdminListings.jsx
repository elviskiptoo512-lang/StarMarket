
import { useEffect, useState } from "react";
import {
    Search,
    RefreshCw,
    Trash2,
    Package,
    X,
    MapPin,
    User,
    Calendar,
} from "lucide-react";
import api from "../services/api";
import "./AdminListings.css";

function AdminListings() {
    const [listings, setListings] = useState([]);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedListing, setSelectedListing] = useState(null);
    const [actionLoading, setActionLoading] = useState("");

    const fetchListings = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/admin/listings", {
                params: { search, status },
            });

            setListings(response.data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load marketplace listings."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const delay = setTimeout(fetchListings, 300);
        return () => clearTimeout(delay);
    }, [search, status]);

    const handleDelete = async (listing) => {
        const confirmed = window.confirm(
            `Permanently delete "${listing.title}"? This action cannot be undone.`
        );

        if (!confirmed) return;

        try {
            setActionLoading(listing._id);

            await api.delete(`/admin/listings/${listing._id}`);

            setSelectedListing(null);
            await fetchListings();

            alert("Listing deleted successfully.");
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Failed to delete listing."
            );
        } finally {
            setActionLoading("");
        }
    };

    return (
        <div className="admin-listings-page">

            <div className="listings-header">
                <div>
                    <h1>Marketplace Listings</h1>
                    <p>Monitor and manage all student marketplace listings.</p>
                </div>

                <button
                    className="listings-refresh-btn"
                    onClick={fetchListings}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            <div className="listings-summary">
                <div className="listings-summary-icon">
                    <Package size={25} />
                </div>

                <div>
                    <h2>{listings.length}</h2>
                    <p>Listings displayed</p>
                </div>
            </div>

            <div className="listings-controls">

                <div className="listings-search">
                    <Search size={19} />

                    <input
                        type="text"
                        placeholder="Search product title or seller..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                >
                    <option value="">All statuses</option>
                    <option value="Available">Available</option>
                    <option value="Reserved">Reserved</option>
                    <option value="Sold">Sold</option>
                </select>

            </div>

            {error && (
                <div className="listings-error">{error}</div>
            )}

            {loading ? (
                <p className="listings-message">Loading listings...</p>
            ) : listings.length === 0 ? (
                <p className="listings-message">No listings found.</p>
            ) : (

                <div className="admin-listings-grid">
                    {listings.map((listing) => (
                        <div className="admin-listing-card" key={listing._id}>

                            <div className="admin-listing-image">
                                <img
                                    src={
                                        listing.images?.[0] ||
                                        "https://placehold.co/600x400?text=No+Image"
                                    }
                                    alt={listing.title}
                                />

                                <span className={`listing-status ${listing.status.toLowerCase()}`}>
                                    {listing.status}
                                </span>
                            </div>

                            <div className="admin-listing-content">

                                <span className="listing-category">
                                    {listing.category}
                                </span>

                                <h3>{listing.title}</h3>

                                <h2>
                                    KES {Number(listing.price).toLocaleString()}
                                </h2>

                                <p>
                                    <User size={15} />
                                    {listing.seller}
                                </p>

                                <p>
                                    <MapPin size={15} />
                                    {listing.location}
                                </p>

                                <div className="admin-listing-actions">

                                    <button
                                        className="view-listing-btn"
                                        onClick={() => setSelectedListing(listing)}
                                    >
                                        View Details
                                    </button>

                                    <button
                                        className="delete-listing-btn"
                                        title="Delete listing"
                                        disabled={actionLoading === listing._id}
                                        onClick={() => handleDelete(listing)}
                                    >
                                        <Trash2 size={17} />
                                    </button>

                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {selectedListing && (
                <div
                    className="listing-modal-overlay"
                    onClick={() => setSelectedListing(null)}
                >
                    <div
                        className="listing-details-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="listing-modal-header">
                            <h2>Listing Details</h2>

                            <button
                                onClick={() => setSelectedListing(null)}
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <div className="listing-modal-body">

                            {selectedListing.images?.length > 0 ? (
                                <div className="listing-modal-images">
                                    {selectedListing.images.map((image, index) => (
                                        <img
                                            key={index}
                                            src={image}
                                            alt={`${selectedListing.title} ${index + 1}`}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <p>No product images available.</p>
                            )}

                            <h2>{selectedListing.title}</h2>

                            <h3>
                                KES {Number(selectedListing.price).toLocaleString()}
                            </h3>

                            <p>{selectedListing.description}</p>

                            <div className="listing-detail-row">
                                <strong>Seller:</strong>
                                <span>{selectedListing.seller}</span>
                            </div>

                            {selectedListing.sellerId?.email && (
                                <div className="listing-detail-row">
                                    <strong>Seller Email:</strong>
                                    <span>{selectedListing.sellerId.email}</span>
                                </div>
                            )}

                            <div className="listing-detail-row">
                                <strong>Category:</strong>
                                <span>{selectedListing.category}</span>
                            </div>

                            <div className="listing-detail-row">
                                <strong>Condition:</strong>
                                <span>{selectedListing.condition}</span>
                            </div>

                            <div className="listing-detail-row">
                                <strong>Location:</strong>
                                <span>{selectedListing.location}</span>
                            </div>

                            <div className="listing-detail-row">
                                <strong>Status:</strong>
                                <span>{selectedListing.status}</span>
                            </div>

                            <div className="listing-detail-row">
                                <strong>Negotiable:</strong>
                                <span>
                                    {selectedListing.negotiable ? "Yes" : "No"}
                                </span>
                            </div>

                            <div className="listing-detail-row">
                                <strong>
                                    <Calendar size={15} /> Date Posted:
                                </strong>
                                <span>
                                    {new Date(
                                        selectedListing.createdAt
                                    ).toLocaleDateString()}
                                </span>
                            </div>

                            <button
                                className="modal-delete-btn"
                                disabled={actionLoading === selectedListing._id}
                                onClick={() => handleDelete(selectedListing)}
                            >
                                <Trash2 size={17} />
                                Delete Listing
                            </button>

                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default AdminListings;
