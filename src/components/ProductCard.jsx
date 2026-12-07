
import { useState } from "react";
import { Link } from "react-router-dom";
import { Heart, MapPin, Star } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./ProductCard.css";

function ProductCard({ product }) {
    const { isAuthenticated, favorites, toggleFavorite } = useAuth();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const isFavorite = favorites.includes(product.id || product._id);

    const handleFavorite = async (event) => {
        event.preventDefault();
        event.stopPropagation();

        if (!isAuthenticated) {
            setError("Please log in to save favorites.");
            return;
        }

        if (saving) return;

        try {
            setSaving(true);
            setError("");
            await toggleFavorite(product.id || product._id);
        } catch (err) {
            console.error("Favorite update failed:", err);
            setError("Unable to update favorite. Try again.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <article className="product-card">

            <Link
                to={`/product/${product.id || product._id}`}
                className="product-image-link"
            >
                <div className="product-image-container">
                    <img
                        src={product.images?.[0]}
                        alt={product.title}
                        className="product-image"
                    />

                    <button
                        className={`favorite-button ${isFavorite ? "active" : ""}`}
                        aria-label={
                            isFavorite
                                ? "Remove from favorites"
                                : "Add to favorites"
                        }
                        onClick={handleFavorite}
                        disabled={saving}
                        type="button"
                    >
                        <Heart
                            size={18}
                            fill={isFavorite ? "currentColor" : "none"}
                        />
                    </button>

                    <span
                        className={`status-badge ${product.status.toLowerCase()}`}
                    >
                        {product.status}
                    </span>
                </div>
            </Link>

            {error && (
                <p className="favorite-error">{error}</p>
            )}

            <div className="product-info">

                <div className="product-category">
                    {product.category}
                </div>

                <Link
                    to={`/product/${product.id || product._id}`}
                    className="product-title-link"
                >
                    <h3 className="product-title">
                        {product.title}
                    </h3>
                </Link>

                <div className="product-price">
                    KSh {Number(product.price).toLocaleString()}
                </div>

                <div className="product-details">
                    <span className="product-condition">
                        {product.condition}
                    </span>

                    <span className="product-location">
                        <MapPin size={14} />
                        {product.location}
                    </span>
                </div>

                <div className="product-seller">
                    <div className="seller-avatar">
                        {product.seller?.charAt(0)}
                    </div>

                    <div className="seller-info">
                        <span>{product.seller}</span>

                        <div className="seller-rating">
                            <Star size={13} fill="currentColor" />
                            {product.rating}
                        </div>
                    </div>

                    {product.verified && (
                        <span className="verified-badge">
                            ✓ Verified
                        </span>
                    )}
                </div>

            </div>
        </article>
    );
}

export default ProductCard;
