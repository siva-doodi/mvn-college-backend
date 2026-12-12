"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/axios";
import { authStorage } from "@/lib/authStorage";

import {
    KeyRound,
    Copy,
    Check,
    RefreshCw,
    ShieldCheck,
    ShieldAlert,
    X,
    Loader2,
    AlertCircle,
    CheckCircle2,
    Clock3,
    UserRound,
    Search,
    Filter,
} from "lucide-react";

export default function StudentPasswordStatusPage() {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [issuing, setIssuing] = useState(null);

    const [error, setError] = useState("");
    const [issued, setIssued] = useState(null);
    const [copied, setCopied] = useState(false);

    // Filter states
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    // Get admin authentication token
    const getAdminHeaders = () => {
        const token = authStorage.getToken("admin");

        if (!token) {
            throw new Error("Please log in as admin");
        }

        return {
            Authorization: `Bearer ${token}`,
        };
    };

    // Fetch student password status
    const loadStudents = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await api.get(
                "/students/password-status",
                {
                    headers: getAdminHeaders(),
                }
            );

            setStudents(
                Array.isArray(response.data?.data)
                    ? response.data.data
                    : []
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    err.message ||
                    "Unable to load student password status."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadStudents();
    }, [loadStudents]);

    // Generate setup/reset code directly
    const issueCode = async (student) => {
        if (issuing !== null) return;

        const purpose =
            student.password_status === "Created"
                ? "reset"
                : "setup";

        setError("");
        setIssued(null);
        setCopied(false);
        setIssuing(student.id);

        try {
            const response = await api.post(
                "/auth/student/issue-code",
                {
                    regNumber: student.registration_number,
                    purpose,
                },
                {
                    headers: getAdminHeaders(),
                }
            );

            const result = response.data?.data;

            if (!response.data?.success || !result?.code) {
                throw new Error(
                    "The server did not return a valid one-time code."
                );
            }

            setIssued({
                name: student.student_name,
                regNumber: student.registration_number,
                purpose,
                code: result.code,
                expiresAt: result.expires_at,
            });

            setCopied(false);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    err.message ||
                    "Unable to issue code. Please try again."
            );
        } finally {
            setIssuing(null);
        }
    };

    // Copy generated code
    const copyCode = async () => {
        if (!issued) return;

        try {
            await navigator.clipboard.writeText(
                issued.code
            );

            setCopied(true);
            setError("");
        } catch {
            setError(
                "Unable to copy the code. Please select and copy it manually."
            );
        }
    };

    // Hide generated code
    const hideIssuedCode = () => {
        setIssued(null);
        setCopied(false);
    };

    // Format date
    const formatDate = (value) => {
        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    // Dashboard counts
    const createdCount = students.filter(
        (student) => student.password_status === "Created"
    ).length;

    const pendingCount = students.length - createdCount;

    // Filtered students logic
    const filteredStudents = students.filter((student) => {
        const matchesSearch =
            student.registration_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            student.student_name?.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesStatus =
            statusFilter === "ALL" ||
            (statusFilter === "CREATED" && student.password_status === "Created") ||
            (statusFilter === "PENDING" && student.password_status !== "Created");

        return matchesSearch && matchesStatus;
    });

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                {/* PAGE HEADER */}
                <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#075e59]">
                            <ShieldCheck size={17} />
                            Student Administration
                        </div>

                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                            Student Password Management
                        </h1>

                        <p className="mt-2 text-sm text-slate-500">
                            Manage student password setup and
                            secure recovery requests.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={loadStudents}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <RefreshCw
                            size={17}
                            className={
                                loading ? "animate-spin" : ""
                            }
                        />
                        Refresh
                    </button>
                </div>

                {/* SUMMARY CARDS */}
                <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {/* Total Students */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-slate-500">
                                Total Students
                            </span>

                            <UserRound
                                size={20}
                                className="text-slate-400"
                            />
                        </div>

                        <p className="mt-3 text-3xl font-bold text-slate-900">
                            {students.length}
                        </p>
                    </div>

                    {/* Password Created */}
                    <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-slate-500">
                                Password Created
                            </span>

                            <CheckCircle2
                                size={20}
                                className="text-emerald-600"
                            />
                        </div>

                        <p className="mt-3 text-3xl font-bold text-emerald-700">
                            {createdCount}
                        </p>
                    </div>

                    {/* Setup Pending */}
                    <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-slate-500">
                                Setup Pending
                            </span>

                            <Clock3
                                size={20}
                                className="text-amber-600"
                            />
                        </div>

                        <p className="mt-3 text-3xl font-bold text-amber-700">
                            {pendingCount}
                        </p>
                    </div>
                </div>

                {/* ERROR MESSAGE */}
                {error && (
                    <div
                        role="alert"
                        className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
                    >
                        <AlertCircle
                            size={20}
                            className="mt-0.5 shrink-0 text-red-600"
                        />

                        <p className="flex-1 text-sm text-red-700">
                            {error}
                        </p>

                        <button
                            type="button"
                            onClick={() => setError("")}
                            aria-label="Dismiss error"
                            className="text-red-500 hover:text-red-700"
                        >
                            <X size={18} />
                        </button>
                    </div>
                )}

                {/* GENERATED CODE - DISPLAY DIRECTLY */}
                {issued && (
                    <div
                        role="status"
                        className="mb-6 overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm"
                    >
                        {/* Code Success Header */}
                        <div className="flex items-start justify-between gap-3 border-b border-emerald-100 bg-emerald-50 px-5 py-4 sm:px-6">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100">
                                    <CheckCircle2
                                        size={23}
                                        className="text-emerald-700"
                                    />
                                </div>

                                <div>
                                    <h2 className="font-bold text-emerald-900">
                                        One-Time Code Issued
                                    </h2>

                                    <p className="mt-1 text-xs text-emerald-700">
                                        Code generated successfully.
                                        Share it securely with the
                                        verified student.
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={hideIssuedCode}
                                aria-label="Hide issued code"
                                className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-slate-900"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Code Details */}
                        <div className="space-y-5 p-5 sm:p-6">
                            <div className="grid gap-4 sm:grid-cols-3">
                                <div>
                                    <p className="text-xs font-medium text-slate-500">
                                        Student Name
                                    </p>

                                    <p className="mt-1 text-sm font-semibold text-slate-900">
                                        {issued.name}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs font-medium text-slate-500">
                                        Registration Number
                                    </p>

                                    <p className="mt-1 text-sm font-semibold text-slate-900">
                                        {issued.regNumber}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs font-medium text-slate-500">
                                        Request Type
                                    </p>

                                    <p className="mt-1 text-sm font-semibold text-[#075e59]">
                                        {issued.purpose === "reset"
                                            ? "Password Reset"
                                            : "First-Time Setup"}
                                    </p>
                                </div>
                            </div>

                            {/* One-Time Code */}
                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    Secure One-Time Code
                                </p>

                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                    <code className="min-w-0 flex-1 select-all break-all rounded-lg border border-slate-200 bg-white px-4 py-3 font-mono text-xs leading-6 text-slate-800">
                                        {issued.code}
                                    </code>

                                    <button
                                        type="button"
                                        onClick={copyCode}
                                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#075e59] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#054a46]"
                                    >
                                        {copied ? (
                                            <Check size={17} />
                                        ) : (
                                            <Copy size={17} />
                                        )}

                                        {copied
                                            ? "Copied"
                                            : "Copy Code"}
                                    </button>
                                </div>
                            </div>

                            {/* Security Information */}
                            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                                <ShieldAlert
                                    size={20}
                                    className="mt-0.5 shrink-0 text-amber-700"
                                />

                                <div>
                                    <p className="text-sm font-semibold text-amber-900">
                                        Confidential Code
                                    </p>

                                    <p className="mt-1 text-xs leading-5 text-amber-800">
                                        Provide this code only to the
                                        verified student. The code is
                                        valid for 30 minutes and can
                                        be used only once.
                                    </p>

                                    <p className="mt-2 text-xs font-medium text-amber-900">
                                        Expires:{" "}
                                        {formatDate(
                                            issued.expiresAt
                                        )}
                                    </p>
                                </div>
                            </div>

                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    onClick={hideIssuedCode}
                                    className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                                >
                                    Hide Code
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* STUDENT PASSWORD TABLE */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
                        <div className="flex items-center gap-2">
                            <KeyRound
                                size={20}
                                className="text-[#075e59]"
                            />

                            <h2 className="text-lg font-bold text-slate-900">
                                Student Password Status
                            </h2>
                        </div>

                        <p className="mt-1 text-sm text-slate-500">
                            Generate setup or recovery codes
                            directly from the student list.
                        </p>
                    </div>

                    {/* FILTERS */}
                    <div className="border-b border-slate-100 bg-slate-50/50 p-4 sm:px-6">
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="relative min-w-[240px] flex-1">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                />
                                <input
                                    type="text"
                                    placeholder="Search by name or registration number..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none transition focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10"
                                />
                            </div>

                            <div className="relative w-full sm:w-64">
                                <Filter
                                    size={16}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                />
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-9 pr-10 text-sm outline-none transition focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10"
                                >
                                    <option value="ALL">All Statuses</option>
                                    <option value="CREATED">Password Created</option>
                                    <option value="PENDING">Setup Pending</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex min-h-56 flex-col items-center justify-center gap-3">
                            <Loader2
                                size={30}
                                className="animate-spin text-[#075e59]"
                            />

                            <p className="text-sm text-slate-500">
                                Loading student records...
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[850px] text-left text-sm">
                                <thead className="bg-[#075e59] text-white">
                                    <tr>
                                        <th className="px-5 py-4 font-semibold">
                                            Registration Number
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Student Name
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Password Status
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Created Date
                                        </th>

                                        <th className="px-5 py-4 text-center font-semibold">
                                            Action
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {filteredStudents.map((student) => {
                                        const created =
                                            student.password_status ===
                                            "Created";

                                        return (
                                            <tr
                                                key={student.id}
                                                className="transition hover:bg-slate-50"
                                            >
                                                <td className="px-5 py-4 font-semibold text-slate-800">
                                                    {student.registration_number}
                                                </td>

                                                <td className="px-5 py-4 text-slate-700">
                                                    {student.student_name}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                                                            created
                                                                ? "bg-emerald-50 text-emerald-700"
                                                                : "bg-amber-50 text-amber-700"
                                                        }`}
                                                    >
                                                        <span
                                                            className={`h-1.5 w-1.5 rounded-full ${
                                                                created
                                                                    ? "bg-emerald-600"
                                                                    : "bg-amber-600"
                                                            }`}
                                                        />

                                                        {student.password_status}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4 text-slate-500">
                                                    {formatDate(
                                                        student.student_password_created_at
                                                    )}
                                                </td>

                                                <td className="px-5 py-4 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            issueCode(student)
                                                        }
                                                        disabled={
                                                            issuing !== null
                                                        }
                                                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#075e59] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#054a46] disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        {issuing === student.id ? (
                                                            <Loader2
                                                                size={15}
                                                                className="animate-spin"
                                                            />
                                                        ) : (
                                                            <KeyRound
                                                                size={15}
                                                            />
                                                        )}

                                                        {issuing === student.id
                                                            ? "Generating..."
                                                            : created
                                                            ? "Issue Reset Code"
                                                            : "Issue Setup Code"}
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>

                            {filteredStudents.length === 0 && (
                                <div className="p-10 text-center">
                                    <UserRound
                                        size={34}
                                        className="mx-auto text-slate-300"
                                    />

                                    <p className="mt-3 text-sm font-medium text-slate-500">
                                        {students.length === 0
                                            ? "No student records found."
                                            : "No students match your current search or filter."}
                                    </p>
                                    
                                    {students.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSearchQuery("");
                                                setStatusFilter("ALL");
                                            }}
                                            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#075e59] hover:underline"
                                        >
                                            Clear filters
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* FOOTER SECURITY NOTE */}
                <div className="mt-5 flex items-start gap-2 text-xs leading-5 text-slate-500">
                    <ShieldCheck
                        size={16}
                        className="mt-0.5 shrink-0"
                    />

                    <p>
                        For student account security, existing
                        passwords cannot be viewed. Administrators
                        can issue one-time setup or recovery codes
                        after verifying student identity.
                    </p>
                </div>
            </div>
        </main>
    );
}