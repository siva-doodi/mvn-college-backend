"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useOrganizations from "@/hooks/website/useOrganizations";

const Icon = ({ d, className = "h-5 w-5" }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d={d} />
    </svg>
);

const ICONS = {
    building: "M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9h.01M9 12h.01M9 15h.01M9 18h.01M15 12h.01M15 15h.01M15 18h.01",
    search: "M21 21l-4.3-4.3M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
    refresh: "M20 7v5h-5M4 17v-5h5M5.6 9a7 7 0 0111.8-2L20 12M4 12l2.6 5a7 7 0 0011.8-2",
    edit: "M12 20h9M16.5 3.5a2.12 2.12 0 013 3L8 18l-4 1 1-4Z",
    list: "M4 6h16M4 12h16M4 18h16",
};

const tints = [
    "from-indigo-500 to-violet-500",
    "from-emerald-500 to-teal-500",
    "from-amber-400 to-orange-500",
    "from-rose-500 to-pink-500",
];

export default function Organizations() {
    const router = useRouter();
    const { data, loading, error, refetch } = useOrganizations();
    const [search, setSearch] = useState("");

    const filteredOrganizations = useMemo(() => {
        const value = search.trim().toLowerCase();
        if (!value) return data;

        return data.filter((item) =>
            [item.name, item.slug, item.text]
                .filter(Boolean)
                .some((field) => String(field).toLowerCase().includes(value))
        );
    }, [data, search]);

    const handleEdit = (item) => {
        router.push(`/organizations/${encodeURIComponent(item.slug)}`);
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Organizations</h1>
                    <p className="mt-1 text-sm text-slate-500">Manage organization information and content.</p>
                </div>

                <button
                    type="button"
                    onClick={refetch}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <Icon d={ICONS.refresh} className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                    Refresh
                </button>
            </div>

            {/* Summary */}
            <div className="grid gap-4 sm:grid-cols-2">
                <SummaryCard label="Total Organizations" value={data.length} icon={ICONS.building} />
                <SummaryCard label="Showing" value={filteredOrganizations.length} icon={ICONS.list} />
            </div>

            {/* Search */}
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                <div className="relative">
                    <Icon d={ICONS.search} className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search organizations by name or slug..."
                        className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                    />
                </div>
            </div>

            {/* Loading */}
            {loading && (
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                    {[1, 2, 3].map((n) => (
                        <div key={n} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
                            <div className="h-24 animate-pulse bg-slate-100" />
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
                    <p className="font-semibold text-red-700">Unable to load organizations</p>
                    <p className="mt-1 text-sm text-red-600">{error}</p>
                    <button type="button" onClick={refetch} className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700">
                        Try Again
                    </button>
                </div>
            )}

            {/* Cards */}
            {!loading && !error && filteredOrganizations.length > 0 && (
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredOrganizations.map((item, i) => (
                        <article
                            key={item.id}
                            className="group flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-lg"
                        >
                            {/* Banner */}
                            <div className={`relative h-24 bg-gradient-to-br ${tints[i % tints.length]}`}>
                                <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/10" />
                                <span className="absolute right-3 top-3 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 shadow-sm">
                                    Active
                                </span>
                                <div className="absolute -bottom-6 left-5 grid h-14 w-14 place-items-center rounded-2xl bg-white text-indigo-600 shadow-md ring-4 ring-white">
                                    <Icon d={ICONS.building} className="h-7 w-7" />
                                </div>
                            </div>

                            {/* Body */}
                            <div className="flex flex-1 flex-col p-5 pt-9">
                                <h2 className="line-clamp-2 text-lg font-bold leading-snug text-slate-900">
                                    {item.name || "Untitled Organization"}
                                </h2>

                                <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-slate-500">
                                    {item.text || "No description available."}
                                </p>

                                {/* Footer */}
                                <div className="mt-auto pt-5">
                                    <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                                        <span className="truncate rounded-md bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-600">
                                            /{item.slug}
                                        </span>

                                        <button
                                            type="button"
                                            onClick={() => handleEdit(item)}
                                            title="Edit"
                                            aria-label={`Edit ${item.name || "organization"}`}
                                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-600"
                                        >
                                            <Icon d={ICONS.edit} className="h-4 w-4" />
                                            Edit
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {/* Empty */}
            {!loading && !error && filteredOrganizations.length === 0 && (
                <div className="rounded-2xl bg-white py-20 text-center shadow-sm ring-1 ring-slate-200">
                    <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-slate-100 text-slate-400">
                        <Icon d={ICONS.building} className="h-7 w-7" />
                    </div>
                    <h3 className="mt-4 font-bold text-slate-800">No organizations found</h3>
                    <p className="mt-1 text-sm text-slate-500">
                        {search ? "Try another search term." : "There are no active organizations available."}
                    </p>
                </div>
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