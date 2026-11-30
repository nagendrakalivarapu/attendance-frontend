
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";

import {
    api,
    TOKEN_KEY,
    USER_KEY,
} from "../lib/api";

const AuthContext = createContext(null);

// --------------------------------------------------
// ROLE-BASED HOME ROUTES
// --------------------------------------------------

export function homeForRole(role) {
    switch (role) {
        case "ADMIN":
            return "/admin";

        case "TEACHER":
            return "/teacher";

        case "STUDENT":
            return "/student";

        default:
            return null;
    }
}

// --------------------------------------------------
// STORAGE HELPERS
// --------------------------------------------------

function clearStoredSession() {
    try {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
    } catch (error) {
        console.error("Unable to clear stored session:", error);
    }
}

function saveStoredSession(token, user) {
    if (!token || !user?.email || !homeForRole(user.role)) {
        throw new Error("Invalid authentication session.");
    }

    try {
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (error) {
        clearStoredSession();

        throw new Error(
            "Unable to save your login session in this browser.",
            { cause: error },
        );
    }
}

// --------------------------------------------------
// AUTH PROVIDER
// --------------------------------------------------

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [ready, setReady] = useState(false);

    // ------------------------------------------------
    // RESTORE AND VERIFY EXISTING SESSION
    // ------------------------------------------------

    useEffect(() => {
        let active = true;

        async function restoreSession() {
            try {
                const token = localStorage.getItem(TOKEN_KEY);

                if (!token) {
                    clearStoredSession();
                    return;
                }

                // Verify the JWT with Spring Boot.
                // The API helper automatically sends Authorization.
                const data = await api.get("/auth/me");

                if (!active) {
                    return;
                }

                if (
                    !data?.email ||
                    !data?.role ||
                    !homeForRole(data.role)
                ) {
                    clearStoredSession();
                    return;
                }

                const sessionUser = {
                    email: data.email,
                    role: data.role,
                };

                // Refresh user information from the backend.
                localStorage.setItem(
                    USER_KEY,
                    JSON.stringify(sessionUser),
                );

                setUser(sessionUser);

            } catch (error) {
                if (!active) {
                    return;
                }

                console.warn(
                    "Unable to restore authenticated session:",
                    error,
                );

                // Invalid, expired, or revoked token.
                clearStoredSession();

                setUser(null);

            } finally {
                if (active) {
                    setReady(true);
                }
            }
        }

        restoreSession();

        return () => {
            active = false;
        };
    }, []);

    // ------------------------------------------------
    // STORE AUTHENTICATED SESSION
    // ------------------------------------------------

    const storeSession = useCallback((data) => {
        if (
            !data?.token ||
            !data?.email ||
            !data?.role ||
            !homeForRole(data.role)
        ) {
            throw new Error(
                "Invalid authentication response. A valid JWT, email and role are required.",
            );
        }

        const sessionUser = {
            email: data.email,
            role: data.role,
        };

        saveStoredSession(data.token, sessionUser);

        setUser(sessionUser);

        return sessionUser;
    }, []);

    // ------------------------------------------------
    // LOGIN
    // ------------------------------------------------

    const login = useCallback(
        async (email, password) => {
            const data = await api.post("/auth/login", {
                email: email.trim(),
                password,
            });

            // Admin and Teacher must complete OTP verification.
            if (data?.requiresOtp === true) {
                return data;
            }

            // Student login returns a JWT immediately.
            storeSession(data);

            return data;
        },
        [storeSession],
    );

    // ------------------------------------------------
    // OTP VERIFICATION
    // ------------------------------------------------

    const verifyOtp = useCallback(
        async (email, otp) => {
            const data = await api.post("/auth/verify-otp", {
                email: email.trim(),
                otp,
            });

            // Store JWT only after successful OTP verification.
            storeSession(data);

            return data;
        },
        [storeSession],
    );

    // ------------------------------------------------
    // RESEND OTP
    // ------------------------------------------------

    const resendOtp = useCallback(async (email) => {
        return api.post("/auth/resend-otp", {
            email: email.trim(),
        });
    }, []);

    // ------------------------------------------------
    // LOGOUT
    // ------------------------------------------------

    const logout = useCallback(async () => {
        try {
            const token = localStorage.getItem(TOKEN_KEY);

            if (token) {
                // API helper automatically attaches the bearer token.
                // Backend revokes this JWT.
                await api.post("/auth/logout");
            }

        } catch (error) {
            console.warn(
                "Server-side logout or token revocation failed:",
                error,
            );

        } finally {
            // Always clear local session.
            clearStoredSession();

            setUser(null);
        }
    }, []);

    // ------------------------------------------------
    // AUTH CONTEXT
    // ------------------------------------------------

    const value = {
        user,
        ready,
        login,
        verifyOtp,
        resendOtp,
        logout,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

// --------------------------------------------------
// AUTH HOOK
// --------------------------------------------------

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider.",
        );
    }

    return context;
}
