
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./Favorites.css";

function Favorites() {
    const { isAuthenticated, favorites } = useAuth();

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchFavorites = async () => {
            if (!isAuthenticated) {
                setLoading(false);
                return;
            }

            try {
                const response = await api.get("/products/favorites");

                setProducts(
                    response.data
                        .filter(Boolean)
                        .map((product) => ({
                            ...product,
                            id: product._id,
                        }))
                );
            } catch (err) {
                console.error("Failed to fetch favorites:", err);
                setError("Unable to load your favorites. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        fetchFavorites();
    }, [isAuthenticated]);

    // Keep the page updated when a product is removed from favorites
    const favoriteProducts = products.filter((product) =>
        favorites.includes(product.id)
    );

    if (!isAuthenticated) {
        return (
            <main className="favorites-page">
                <div className="favorites-empty">
                    <Heart size={48} />
                    <h2>Log in to view your favorites</h2>
                    <p>Save products you love and find them here later.</p>
                    <Link to="/login" className="favorites-browse-button">
                        Log In
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <main className="favorites-page">
            <div className="favorites-header">
                <div>
                    <h1>My Favorites</h1>
                    <p>Products you've saved for later.</p>
                </div>

                <span className="favorites-count">
                    {favoriteProducts.length} Saved
                </span>
            </div>

            {loading ? (
                <p className="favorites-message">Loading your favorites...</p>
            ) : error ? (
                <p className="favorites-error">{error}</p>
            ) : favoriteProducts.length === 0 ? (
                <div className="favorites-empty">
                    <Heart size={48} />
                    <h2>No favorites yet</h2>
                    <p>
                        Browse StarMarket and tap the heart icon on products
                        you like.
                    </p>
                    <Link to="/browse" className="favorites-browse-button">
                        Browse Products
                    </Link>
                </div>
            ) : (
                <div className="favorites-grid">
                    {favoriteProducts.map((product) => (
                        <ProductCard
                            key={product.id}
                            product={product}
                        />
                    ))}
                </div>
            )}
        </main>
    );
}

export default Favorites;
