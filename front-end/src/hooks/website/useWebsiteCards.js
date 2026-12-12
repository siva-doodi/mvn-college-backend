
import { useCallback, useEffect, useState } from "react";
import { getWebsiteCards } from "@/services/website/websiteCardsService";

const DEFAULT_PAGINATION = {
    totalRecords: 0,
    currentPage: 1,
    limit: 10,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
};

export default function useWebsiteCards(
    tableName,
    { search = "", page = 1, limit = 10, status = "" } = {}
) {
    const [data, setData] = useState([]);
    const [pagination, setPagination] = useState(DEFAULT_PAGINATION);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchCards = useCallback(async () => {
        if (!tableName) {
            setData([]);
            setPagination(DEFAULT_PAGINATION);
            setLoading(false);
            setError("Page table is not configured");
            return;
        }

        try {
            setLoading(true);
            setError("");

            const params = {
                search: search.trim(),
                page,
                limit,
            };

            if (status) {
                params.status = status;
            }

            const response = await getWebsiteCards(tableName, params);

            if (!response?.success) {
                throw new Error(
                    response?.message || "Failed to load website content"
                );
            }

            setData(Array.isArray(response.data) ? response.data : []);

            setPagination({
                ...DEFAULT_PAGINATION,
                ...(response.pagination || {}),
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Failed to load website content"
            );

            setData([]);
            setPagination(DEFAULT_PAGINATION);
        } finally {
            setLoading(false);
        }
    }, [tableName, search, page, limit, status]);

    useEffect(() => {
        fetchCards();
    }, [fetchCards]);

    return {
        data,
        pagination,
        loading,
        error,
        refetch: fetchCards,
    };
}
