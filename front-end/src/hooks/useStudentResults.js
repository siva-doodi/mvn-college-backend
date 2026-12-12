"use client";

import { useCallback, useEffect, useState } from "react";

import { resultsService } from "@/services/resultsService";
export default function useStudentResults() {
    const [semester, setSemester] = useState(1);
    const [result, setResult] = useState(null);
    const [examinations, setExaminations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchResults = useCallback(async (selectedSemester, signal) => {
        try {
            setLoading(true);
            setError("");

            const response = await resultsService.getResults(
                selectedSemester,
                signal
            );

            if (!response?.success) {
                throw new Error(
                    response?.message || "Unable to fetch results"
                );
            }

            const data = response.data || {};

            setResult(data);
            setExaminations(
                Array.isArray(data.examinations)
                    ? data.examinations
                    : []
            );
        } catch (err) {
            if (err.name === "CanceledError" || err.name === "AbortError") {
                return;
            }

            setResult(null);
            setExaminations([]);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Something went wrong while fetching results."
            );
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        fetchResults(semester, controller.signal);

        return () => controller.abort();
    }, [semester, fetchResults]);

    const changeSemester = (value) => {
        setSemester(Number(value));
    };

    const refresh = () => {
        fetchResults(semester);
    };

    return {
        semester,
        result,
        examinations,
        loading,
        error,
        changeSemester,
        refresh,
    };
}