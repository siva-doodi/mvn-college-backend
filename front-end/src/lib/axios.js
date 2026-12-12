
import axios from "axios";

const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    timeout: 15000,
});

api.interceptors.request.use(
    (config) => {
        if (typeof window !== "undefined") {
            const role = localStorage.getItem("auth_role");

            const token = role
                ? localStorage.getItem(`${role}_token`)
                : null;

            console.log("API REQUEST:", config.url);
            console.log("ACTIVE ROLE:", role);
            console.log("TOKEN EXISTS:", !!token);

            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        }

        if (
            typeof FormData !== "undefined" &&
            config.data instanceof FormData
        ) {
            delete config.headers["Content-Type"];
        } else {
            config.headers["Content-Type"] = "application/json";
        }

        return config;
    },
    (error) => Promise.reject(error)
);

export default api;
