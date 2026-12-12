
"use client";

import {
    createContext,
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import { authService } from "@/services/auth/authService";
import { authStorage } from "@/lib/authStorage";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [role, setRole] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);

    // Restore saved authentication on page refresh
    useEffect(() => {
        const storedRole = authStorage.getRole();

        if (storedRole) {
            const storedToken =
                authStorage.getToken(storedRole);

            const storedUser =
                authStorage.getUser(storedRole);

            if (
                storedToken &&
                storedUser &&
                storedUser.role === storedRole
            ) {
                setRole(storedRole);
                setToken(storedToken);
                setUser(storedUser);
            } else {
                authStorage.clearAuth(storedRole);
                setRole(null);
                setToken(null);
                setUser(null);
            }
        }

        setLoading(false);
    }, []);

    // Login
    const login = useCallback(async (loginRole, credentials) => {
        const response = await authService.login(
            loginRole,
            credentials
        );

        if (
            !response.success ||
            !response.data?.token ||
            !response.data?.user
        ) {
            throw new Error(
                response.message || "Login failed"
            );
        }

        const {
            token: newToken,
            user: newUser,
        } = response.data;

        if (newUser.role !== loginRole) {
            throw new Error(
                "Login role does not match account role"
            );
        }

        authStorage.setAuth(
            loginRole,
            newToken,
            newUser
        );

        setToken(newToken);
        setUser(newUser);
        setRole(loginRole);

        return response;
    }, []);

    // Logout: clear both storage and React state
    const logout = useCallback((logoutRole) => {
        const activeRole =
            logoutRole || authStorage.getRole();

        if (activeRole) {
            authStorage.clearAuth(activeRole);
        }

        setUser(null);
        setToken(null);
        setRole(null);
    }, []);

    const value = useMemo(
        () => ({
            user,
            role,
            token,
            loading,
            isAuthenticated: Boolean(
                token && user && role
            ),
            login,
            logout,
        }),
        [user, role, token, loading, login, logout]
    );

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}
