
import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("user")) || null;
        } catch {
            return null;
        }
    });

    const [favorites, setFavorites] = useState([]);

    const saveSession = (data) => {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        setUser(data.user);
    };

    const register = async (formData) => {
        const response = await api.post("/auth/register", formData);
        saveSession(response.data);
        return response.data;
    };

    const login = async (formData) => {
        const response = await api.post("/auth/login", formData);
        saveSession(response.data);
        return response.data;
    };

    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
        setFavorites([]);
    };

    // Load saved favorites when a student logs in
    useEffect(() => {
        const fetchFavorites = async () => {
            if (!user || !localStorage.getItem("token")) {
                setFavorites([]);
                return;
            }

            try {
                const response = await api.get("/products/favorites");

                setFavorites(
                    response.data
                        .filter(Boolean)
                        .map((product) => product._id)
                );
            } catch (error) {
                console.error("Failed to load favorites:", error);
                setFavorites([]);
            }
        };

        fetchFavorites();
    }, [user]);

    // Add or remove a product from favorites
    const toggleFavorite = async (productId) => {
        const alreadyFavorite = favorites.includes(productId);

        if (alreadyFavorite) {
            await api.delete(`/products/${productId}/favorite`);

            setFavorites((previous) =>
                previous.filter((id) => id !== productId)
            );
        } else {
            await api.post(`/products/${productId}/favorite`);

            setFavorites((previous) =>
                previous.includes(productId)
                    ? previous
                    : [...previous, productId]
            );
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: Boolean(user),
                favorites,
                toggleFavorite,
                register,
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
