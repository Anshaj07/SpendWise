import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadUser = async () => {
            try {
                if (localStorage.getItem("access")) {
                    const response = await api.get("auth/profile/");
                    setUser(response.data);
                }
            } catch {
                localStorage.removeItem("access");
                localStorage.removeItem("refresh");
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        loadUser();
    }, []);

    const login = async (username, password) => {
        const response = await api.post("auth/login/", {
            username,
            password,
        });

        localStorage.setItem("access", response.data.access);
        localStorage.setItem("refresh", response.data.refresh);

        const profile = await api.get("auth/profile/");
        setUser(profile.data);
    };

    const register = async (data) => {
        await api.post("auth/register/", data);
        await login(data.username, data.password);
    };

    const logout = () => {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{ user, loading, login, register, logout, setUser }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}