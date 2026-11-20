
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";

import { api, USER_KEY } from "./api";

const AuthContext = createContext(null);

export function homeForRole(role) {
    if (role === "ADMIN") return "/admin";
    if (role === "TEACHER") return "/teacher";
    if (role === "STUDENT") return "/student";

    return null;
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [ready, setReady] = useState(false);

    // Restore the authenticated session using the HttpOnly cookie.
    useEffect(() => {
        let active = true;

        async function restoreSession() {
            try {
                const data = await api.get("/auth/me");

                if (active && data?.email && data?.role) {
                    const next = {
                        email: data.email,
                        role: data.role,
                    };

                    setUser(next);
                }
            } catch {
                if (active) {
                    setUser(null);
                }
            } finally {
                if (active) {
                    // Remove old JWT-based localStorage data.
                    window.localStorage.removeItem("token");
                    window.localStorage.removeItem(USER_KEY);

                    setReady(true);
                }
            }
        }

        restoreSession();

        return () => {
            active = false;
        };
    }, []);

    // Store only non-sensitive user information in React state.
    const storeSession = useCallback((data) => {
        if (!data?.email || !data?.role) {
            throw new Error("Invalid authentication response.");
        }

        const next = {
            email: data.email,
            role: data.role,
        };

        setUser(next);
    }, []);

    const login = useCallback(async (email, password) => {
        const data = await api.post("/auth/login", {
            email,
            password,
        });

        // Admin and teacher accounts must complete OTP verification.
        if (data?.requiresOtp) {
            return data;
        }

        // JWT is now stored in the HttpOnly cookie, not in JSON.
        if (data?.email && data?.role) {
            storeSession(data);
        } else {
            throw new Error("Invalid login response.");
        }

        return data;
    }, [storeSession]);

    const verifyOtp = useCallback(async (email, otp) => {
        const data = await api.post("/auth/verify-otp", {
            email,
            otp,
        });

        // Successful OTP verification sets the HttpOnly cookie.
        if (!data?.email || !data?.role) {
            throw new Error("Invalid OTP verification response.");
        }

        storeSession(data);

        return data;
    }, [storeSession]);

    const resendOtp = useCallback((email) => {
        return api.post("/auth/resend-otp", { email });
    }, []);

    const logout = useCallback(async () => {
        try {
            await api.post("/auth/logout", {});
        } catch (error) {
            console.error("Server logout request failed:", error);
        } finally {
            setUser(null);

            // Remove any old local JWT/session data.
            window.localStorage.removeItem("token");
            window.localStorage.removeItem(USER_KEY);
        }
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                ready,
                login,
                verifyOtp,
                resendOtp,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
}
