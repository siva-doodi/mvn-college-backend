
"use client";

import { useCallback, useEffect, useState } from "react";
import studentService from "@/services/studentListService";

const getArray = (response, keys = []) => {
    if (Array.isArray(response)) return response;

    const data = response?.data;

    if (Array.isArray(data)) return data;

    for (const key of keys) {
        if (Array.isArray(data?.[key])) return data[key];
        if (Array.isArray(response?.[key])) return response[key];
    }

    return [];
};

export default function useStudents() {
    const [students, setStudents] = useState([]);
    const [programs, setPrograms] = useState([]);
    const [academicSessions, setAcademicSessions] = useState([]);

    const [filters, setFilters] = useState({
        search: "",
        academic_session_id: "",
        program_id: "",
        page: 1,
        limit: 10,
    });

    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
    });

    const [loading, setLoading] = useState({
        students: true,
        filters: true,
        update: false,
    });

    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [searchInput, setSearchInput] = useState("");

    // LOAD FILTER OPTIONS
    const fetchFilterOptions = useCallback(async () => {
        setLoading((prev) => ({ ...prev, filters: true }));

        try {
            const [programResponse, sessionResponse] =
                await Promise.all([
                    studentService.getPrograms(),
                    studentService.getAcademicSessions(),
                ]);

            setPrograms(
                getArray(programResponse, [
                    "programs",
                    "degreePrograms",
                ])
            );

            setAcademicSessions(
                getArray(sessionResponse, [
                    "academicSessions",
                    "sessions",
                ])
            );
        } catch (err) {
            console.error("Filter options error:", err);
        } finally {
            setLoading((prev) => ({ ...prev, filters: false }));
        }
    }, []);

    // FETCH STUDENTS
    const fetchStudents = useCallback(async (params = filters) => {
        setLoading((prev) => ({ ...prev, students: true }));
        setError("");

        try {
            const response = await studentService.getStudents({
                search: params.search || undefined,
                academic_session_id:
                    params.academic_session_id || undefined,
                program_id: params.program_id || undefined,
                page: params.page,
                limit: params.limit,
            });

            if (!response?.success) {
                throw new Error(
                    response?.message || "Failed to fetch students"
                );
            }

            const result = response.data || {};

            setStudents(
                Array.isArray(result.students)
                    ? result.students
                    : []
            );

            setPagination({
                total: Number(result.pagination?.total || 0),
                page: Number(result.pagination?.page || params.page),
                limit: Number(result.pagination?.limit || params.limit),
                totalPages: Number(
                    result.pagination?.totalPages || 0
                ),
            });
        } catch (err) {
            console.error("Fetch students error:", err);

            setStudents([]);
            setPagination({
                total: 0,
                page: params.page,
                limit: params.limit,
                totalPages: 0,
            });

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load students"
            );
        } finally {
            setLoading((prev) => ({ ...prev, students: false }));
        }
    }, [filters]);

    // LOAD FILTER OPTIONS ON MOUNT
    useEffect(() => {
        fetchFilterOptions();
    }, [fetchFilterOptions]);

    // DEBOUNCED SEARCH
    useEffect(() => {
        const timer = setTimeout(() => {
            setFilters((prev) => {
                if (prev.search === searchInput.trim()) {
                    return prev;
                }

                return {
                    ...prev,
                    search: searchInput.trim(),
                    page: 1,
                };
            });
        }, 400);

        return () => clearTimeout(timer);
    }, [searchInput]);

    // FETCH WHEN FILTERS CHANGE
    useEffect(() => {
        fetchStudents(filters);
    }, [filters, fetchStudents]);

    // UPDATE FILTER
    const updateFilter = (name, value) => {
        setFilters((prev) => ({
            ...prev,
            [name]: value,
            page: 1,
        }));
    };

    // CHANGE PAGE
    const changePage = (page) => {
        setFilters((prev) => ({
            ...prev,
            page,
        }));
    };

    // CHANGE PAGE SIZE
    const changeLimit = (limit) => {
        setFilters((prev) => ({
            ...prev,
            limit: Number(limit),
            page: 1,
        }));
    };

    // RESET FILTERS
    const resetFilters = () => {
        setSearchInput("");

        setFilters({
            search: "",
            academic_session_id: "",
            program_id: "",
            page: 1,
            limit: 10,
        });
    };

    // EDIT STUDENT
    const updateStudent = async (studentId, payload) => {
        setLoading((prev) => ({ ...prev, update: true }));
        setError("");
        setSuccessMessage("");

        try {
            const response = await studentService.updateStudent(
                studentId,
                payload
            );

            if (!response?.success) {
                throw new Error(
                    response?.message || "Failed to update student"
                );
            }

            setSuccessMessage(
                response.message || "Student updated successfully"
            );

            await fetchStudents(filters);

            return {
                success: true,
                data: response.data,
            };
        } catch (err) {
            console.error("Update student error:", err);

            const message =
                err.response?.data?.message ||
                err.message ||
                "Unable to update student";

            setError(message);

            return {
                success: false,
                message,
            };
        } finally {
            setLoading((prev) => ({ ...prev, update: false }));
        }
    };

    return {
        students,
        programs,
        academicSessions,
        filters,
        pagination,
        loading,
        error,
        successMessage,
        searchInput,
        setSearchInput,
        updateFilter,
        changePage,
        changeLimit,
        resetFilters,
        updateStudent,
        fetchStudents,
    };
}
