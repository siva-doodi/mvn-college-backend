
const VALID_ROLES = ["admin", "student", "faculty"];

export const authStorage = {
    setAuth(role, token, user) {
        if (typeof window === "undefined") return;

        if (!VALID_ROLES.includes(role)) {
            throw new Error("Invalid user role");
        }

        localStorage.setItem(
            `${role}_token`,
            token
        );

        localStorage.setItem(
            `${role}_user`,
            JSON.stringify(user)
        );

        localStorage.setItem("auth_role", role);
    },

    getToken(role) {
        if (typeof window === "undefined") {
            return null;
        }

        const activeRole =
            role || localStorage.getItem("auth_role");

        if (!VALID_ROLES.includes(activeRole)) {
            return null;
        }

        return localStorage.getItem(
            `${activeRole}_token`
        );
    },

    getUser(role) {
        if (typeof window === "undefined") {
            return null;
        }

        const activeRole =
            role || localStorage.getItem("auth_role");

        if (!VALID_ROLES.includes(activeRole)) {
            return null;
        }

        try {
            const storedUser = localStorage.getItem(
                `${activeRole}_user`
            );

            return storedUser
                ? JSON.parse(storedUser)
                : null;
        } catch {
            return null;
        }
    },

    getRole() {
        if (typeof window === "undefined") {
            return null;
        }

        const role =
            localStorage.getItem("auth_role");

        return VALID_ROLES.includes(role)
            ? role
            : null;
    },

    clearAuth(role) {
        if (typeof window === "undefined") {
            return;
        }

        const activeRole = role || this.getRole();

        if (!VALID_ROLES.includes(activeRole)) {
            return;
        }

        localStorage.removeItem(
            `${activeRole}_token`
        );

        localStorage.removeItem(
            `${activeRole}_user`
        );

        if (this.getRole() === activeRole) {
            localStorage.removeItem("auth_role");
        }
    },

    isAuthenticated(role) {
        return Boolean(
            this.getToken(role) &&
            this.getUser(role)
        );
    },
};
