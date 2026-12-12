
import api from "@/lib/axios";

const LOGIN_ENDPOINTS = {
    admin: "/auth/admin/login",
    student: "/auth/student/login",
    faculty: "/auth/faculty/login",
};

export const authService = {
    async login(role, credentials) {
        const endpoint = LOGIN_ENDPOINTS[role];

        if (!endpoint) {
            throw new Error("Invalid login role");
        }

        const payload =
            role === "student"
                ? {
                    identifier: credentials.regNumber,
                    password: credentials.password,
                }
                : {
                    email: credentials.email,
                    password: credentials.password,
                };

        const response = await api.post(
            endpoint,
            payload
        );

        return response.data;
    },

    async getProfile() {
        const response = await api.get("/auth/me");
        return response.data;
    },
};
