"use client";

import { useEffect, useState } from "react";
import useWebsiteCards from "@/hooks/website/useWebsiteCards";
import { useRouter } from "next/navigation";
const Icon = ({ d, className = "h-5 w-5" }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d={d} />
    </svg>
);

const formatDate = (date) => {
    if (!date) return "—";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "—";
    return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

const isPublished = (status) => status === true || status === 1 || status === "1" || status === "true";

const getBackendImage = (image) => {
    if (!image) return "";
    if (/^https?:\/\//i.test(image)) return image;
    const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");
    return `${backendUrl}${image.startsWith("/") ? "" : "/"}${image}`;
};

export default function WebsiteCards({

    tableName,
    pageName,
    pageTitle = "Website Content",
    description = "View and manage your website content.",
    imageLabel = "Content Image",
    onEdit = (item) => console.log("Edit website card:", item),
    onDelete = (item) => console.log("Delete website card:", item.id),
}) {
    const router = useRouter();
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
        return () => clearTimeout(timer);
    }, [search]);

    const { data, pagination, loading, error, refetch } = useWebsiteCards(tableName, {
        search: debouncedSearch, page, limit, status,
    });

    const handleSearch = (v) => { setSearch(v); setPage(1); };
    const handleStatusChange = (v) => { setStatus(v); setPage(1); };
    const handleLimitChange = (v) => { setLimit(Number(v)); setPage(1); };

    const startRecord = pagination.totalRecords === 0 ? 0 : (pagination.currentPage - 1) * pagination.limit + 1;
    const endRecord = Math.min(pagination.currentPage * pagination.limit, pagination.totalRecords);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">{pageTitle}</h1>
                    <p className="mt-1 text-sm text-slate-500">{description}</p>
                </div>
                <button type="button" onClick={refetch} disabled={loading}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60">
                    <Icon d="M20 7v5h-5M4 17v-5h5M5.6 9a7 7 0 0111.8-2L20 12M4 12l2.6 5a7 7 0 0011.8-2" className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                    Refresh
                </button>
            </div>

            {/* Summary */}
            <div className="grid gap-4 sm:grid-cols-3">
                <SummaryCard label="Matching Records" value={pagination.totalRecords} icon="M4 5h16M4 12h16M4 19h16" />
                <SummaryCard label="Current Page" value={pagination.currentPage} icon="M5 4h14v16H5zM9 8h6M9 12h6M9 16h4" />
                <SummaryCard label="Total Pages" value={pagination.totalPages} icon="M4 6h16M4 12h16M4 18h16" />
            </div>

            {/* Search and filters */}
            <div className="flex w-full flex-col gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                <div className="w-full">
                    <div className="relative w-full">
                        <Icon
                            d="M21 21l-4.3-4.3M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                            className="absolute left-3 top-2.5 h-5 w-5 text-slate-400"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => handleSearch(e.target.value)}
                            placeholder="Search content..."
                            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                        />
                    </div>
                </div>
            </div>

            {/* Loading */}
            {loading && (
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                    {[1, 2, 3].map((n) => (
                        <div key={n} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
                            <div className="aspect-[16/9] animate-pulse bg-slate-100" />
                            <div className="space-y-3 p-5">
                                <div className="h-5 w-3/4 animate-pulse rounded bg-slate-100" />
                                <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                                <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Error */}
            {!loading && error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
                    <p className="font-semibold text-red-700">Unable to load content</p>
                    <p className="mt-1 text-sm text-red-600">{error}</p>
                    <button type="button" onClick={refetch} className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700">Try Again</button>
                </div>
            )}

            {/* Cards */}
            {!loading && !error && (
                <>
                    {data.length > 0 ? (
                        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                            {data.map((item) => {
                                const published = isPublished(item.status);
                                const image = getBackendImage(item.img1);

                                return (
                                    <article key={item.id}
                                        className="group flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-lg">
                                        {/* Image */}
                                        <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                                            {image ? (
                                                <img src={image} alt={item.title || imageLabel} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                                            ) : (
                                                <div className="grid h-full w-full place-items-center bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
                                                    <Icon d="M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4" className="h-12 w-12 opacity-70" />
                                                </div>
                                            )}
                                            <span className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold shadow-sm ${published ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                                                {published ? "Published" : "Draft"}
                                            </span>
                                        </div>

                                        {/* Body: everything (including buttons) lives inside the padding */}
                                        <div className="flex flex-1 flex-col p-5">
                                            {item.subtitle && (
                                                <p className="mb-2 line-clamp-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">{item.subtitle}</p>
                                            )}
                                            <h2 className="line-clamp-2 text-lg font-bold leading-snug text-slate-900">{item.title}</h2>
                                            {item.text && (
                                                <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-500">{item.text}</p>
                                            )}

                                            {/* Pushed to the bottom so all cards line up */}
                                            <div className="mt-auto pt-5">
                                                <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                                                    <span className="truncate text-xs text-slate-400">{item.slug}</span>
                                                    <span className="shrink-0 text-xs font-medium text-slate-500">{formatDate(item.created_at)}</span>
                                                </div>

                                                <div className="mt-4 grid grid-cols-2 gap-3">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            router.push(`/${pageName}/${encodeURIComponent(item.slug)}`)
                                                        }
                                                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100"
                                                    >
                                                        <Icon
                                                            d="M12 20h9M16.5 3.5a2.12 2.12 0 013 3L8 18l-4 1 1-4Z"
                                                            className="h-4 w-4"
                                                        />
                                                        Edit
                                                    </button>
                                                    <button type="button" onClick={() => onDelete(item)}
                                                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-100">
                                                        <Icon d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 11v5m4-5v5" className="h-4 w-4" />
                                                        Delete
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="rounded-2xl bg-white py-20 text-center shadow-sm ring-1 ring-slate-200">
                            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-slate-100 text-slate-400">
                                <Icon d="M21 21l-4.3-4.3M17 11a6 6 0 11-12 0 6 6 0 0112 0z" className="h-7 w-7" />
                            </div>
                            <h3 className="mt-4 font-bold text-slate-800">No content found</h3>
                            <p className="mt-1 text-sm text-slate-500">Try another search or filter.</p>
                        </div>
                    )}

                    {/* Pagination */}
                    {pagination.totalRecords > 0 && (
                        <div className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm text-slate-500">
                                Showing <span className="font-semibold text-slate-800">{startRecord}–{endRecord}</span> of{" "}
                                <span className="font-semibold text-slate-800">{pagination.totalRecords}</span> records
                            </p>
                            <div className="flex items-center gap-2">
                                <button type="button" disabled={!pagination.hasPreviousPage || loading} onClick={() => setPage((c) => Math.max(1, c - 1))}
                                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
                                <span className="px-2 text-sm font-semibold text-slate-700">{pagination.currentPage} / {pagination.totalPages}</span>
                                <button type="button" disabled={!pagination.hasNextPage || loading} onClick={() => setPage((c) => c + 1)}
                                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Next</button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

function SummaryCard({ label, value, icon }) {
    return (
        <div className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon d={icon} className="h-6 w-6" />
            </div>
            <div>
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
            </div>
        </div>
    );
}