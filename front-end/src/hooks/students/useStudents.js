"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  getStudents,
} from "@/services/students/studentService";

const PAGE_LIMIT = 10;

const DEFAULT_PAGINATION = {
  totalRecords: 0,
  currentPage: 1,
  limit: PAGE_LIMIT,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

export default function useStudents(initialData) {
  // ==========================================
  // STUDENT DATA
  // ==========================================

  const [students, setStudents] = useState(
    initialData?.data || []
  );

  const [departments, setDepartments] = useState(
    initialData?.filters?.departments || []
  );

  const [years, setYears] = useState(
    initialData?.filters?.years || []
  );

  const [pagination, setPagination] = useState(
    initialData?.pagination || DEFAULT_PAGINATION
  );

  // ==========================================
  // FILTERS
  // ==========================================

  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [year, setYear] = useState("");
  const [semester, setSemester] = useState("");

  // ==========================================
  // LOADING AND ERROR STATES
  // ==========================================

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const requestIdRef = useRef(0);
  const controllerRef = useRef(null);

  // ==========================================
  // FETCH STUDENTS
  // ==========================================

  const fetchStudents = useCallback(
    async (params = {}) => {
      const requestId = ++requestIdRef.current;

      // Cancel any previous request.
      if (controllerRef.current) {
        controllerRef.current.abort();
      }

      const controller = new AbortController();

      controllerRef.current = controller;

      try {
        setLoading(true);
        setError("");

        const response = await getStudents(
          {
            search: params.search ?? search,

            department_id:
              params.department_id ?? departmentId,

            year: params.year ?? year,

            semester: params.semester ?? semester,

            page: params.page ?? 1,

            limit: PAGE_LIMIT,
          },
          {
            signal: controller.signal,
          }
        );

        // Ignore outdated or cancelled requests.
        if (
          requestId !== requestIdRef.current ||
          controller.signal.aborted
        ) {
          return;
        }

        if (!response?.success) {
          throw new Error(
            response?.message ||
              "Failed to fetch students."
          );
        }

        setStudents(response.data || []);

        setDepartments(
          response.filters?.departments || []
        );

        setYears(
          response.filters?.years || []
        );

        setPagination(
          response.pagination || DEFAULT_PAGINATION
        );
      } catch (err) {
        // Ignore intentionally cancelled requests.
        if (
          controller.signal.aborted ||
          requestId !== requestIdRef.current
        ) {
          return;
        }

        console.error("Students API Error:", err);

        setStudents([]);
        setPagination(DEFAULT_PAGINATION);

        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load students."
        );
      } finally {
        if (
          requestId === requestIdRef.current &&
          !controller.signal.aborted
        ) {
          setLoading(false);
        }
      }
    },
    [search, departmentId, year, semester]
  );

  // ==========================================
  // INITIAL LOAD AND FILTER CHANGES
  // ==========================================

  useEffect(() => {
    setLoading(true);

    // Invalidate the previous request immediately.
    requestIdRef.current += 1;

    controllerRef.current?.abort();

    const timer = setTimeout(() => {
      fetchStudents({
        page: 1,
      });
    }, 350);

    return () => {
      clearTimeout(timer);

      requestIdRef.current += 1;

      controllerRef.current?.abort();
    };
  }, [fetchStudents]);

  // ==========================================
  // YEAR FILTER
  // ==========================================

  const handleYearChange = (value) => {
    setYear(value);

    // Reset semester when the year changes.
    setSemester("");
  };

  // ==========================================
  // SEMESTER FILTER
  // ==========================================

  const handleSemesterChange = (value) => {
    setSemester(value);
  };

  // ==========================================
  // PAGINATION
  // ==========================================

  const handlePageChange = (page) => {
    if (
      page < 1 ||
      page > pagination.totalPages ||
      loading
    ) {
      return;
    }

    fetchStudents({
      page,
    });
  };

  // ==========================================
  // CLEAR FILTERS
  // ==========================================

  const clearFilters = () => {
    if (
      !search &&
      !departmentId &&
      !year &&
      !semester
    ) {
      fetchStudents({
        page: 1,
      });

      return;
    }

    setSearch("");
    setDepartmentId("");
    setYear("");
    setSemester("");
  };

  // ==========================================
  // REFRESH CURRENT PAGE
  // ==========================================

  const refresh = useCallback(
    (page = pagination.currentPage) => {
      return fetchStudents({
        page,
      });
    },
    [fetchStudents, pagination.currentPage]
  );

  // ==========================================
  // RETURN
  // ==========================================

  return {
    students,
    departments,
    years,
    pagination,

    search,
    departmentId,
    year,
    semester,

    loading,
    error,

    handleSearch: setSearch,

    handleDepartmentChange: setDepartmentId,

    handleYearChange,
    handleSemesterChange,
    handlePageChange,

    clearFilters,
    refresh,
  };
}