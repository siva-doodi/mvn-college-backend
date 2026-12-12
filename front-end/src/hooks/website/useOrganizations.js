
"use client";

import { useCallback, useEffect, useState } from "react";
import { getOrganizations } from "@/services/website/organizationDetailsService";

export default function useOrganizations() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchOrganizations = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getOrganizations();

            if (!response?.success) {
                throw new Error(
                    response?.message || "Failed to fetch organizations"
                );
            }

            setData(Array.isArray(response.data) ? response.data : []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Something went wrong while fetching organizations"
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchOrganizations();
    }, [fetchOrganizations]);

    return {
        data,
        loading,
        error,
        refetch: fetchOrganizations,
    };
}
