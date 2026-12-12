
"use client";

import { useMemo, useState } from "react";

const slugify = (value = "") =>
    value.toLowerCase().trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

const today = () => new Date().toISOString().slice(0, 10);

const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });

const input =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100";

const tints = [
    "from-indigo-500 to-violet-500",
    "from-emerald-500 to-teal-500",
    "from-amber-400 to-orange-500",
    "from-rose-500 to-pink-500",
];

const Icon = ({ d, className = "h-5 w-5" }) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <path d={d} />
    </svg>
);

const BLANK = {
    title: "",
    slug: "",
    text: "",
    desc1: "",
    desc2: "",
    desc3: "",
    img1: "",
    status: "published",
};

export default function StaticContentManager({
    pageTitle,
    description,
    initialData = [],
    imageLabel = "Cover Image",
}) {
    const [records, setRecords] = useState(initialData);
    const [edit, setEdit] = useState(null);
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("all");
    const [slugTouched, setSlugTouched] = useState(false);
    const [deleteRecord, setDeleteRecord] = useState(null);
    const [toast, setToast] = useState("");

    const notify = (message) => {
        setToast(message);
        setTimeout(() => setToast(""), 2500);
    };

    const filtered = useMemo(() => {
        return records.filter((record) => {
            const matchesFilter =
                filter === "all" || record.status === filter;

            const matchesSearch = [
                record.title,
                record.slug,
                record.text,
                record.desc1,
            ].some((value) =>
                String(value || "")
                    .toLowerCase()
                    .includes(query.toLowerCase())
            );

            return matchesFilter && matchesSearch;
        });
    }, [records, filter, query]);

    const count = (status) =>
        records.filter((item) => item.status === status).length;

    const openEditor = (record = null) => {
        setEdit(record ? { ...record } : { ...BLANK });
        setSlugTouched(Boolean(record));
    };

    const updateField = (field, value) => {
        setEdit((previous) => ({
            ...previous,
            [field]: value,
            ...(field === "title" && !slugTouched
                ? { slug: slugify(value) }
                : {}),
        }));
    };

    const save = () => {
        if (!edit.title.trim()) {
            notify("Title is required");
            return;
        }

        const record = {
            ...edit,
            slug: edit.slug || slugify(edit.title),
        };

        if (record.id) {
            setRecords((previous) =>
                previous.map((item) =>
                    item.id === record.id ? record : item
                )
            );
            notify("Content updated successfully");
        } else {
            setRecords((previous) => [
                {
                    ...record,
                    id: Date.now(),
                    created_at: today(),
                },
                ...previous,
            ]);
            notify("Content created successfully");
        }

        setEdit(null);
    };

    const remove = () => {
        setRecords((previous) =>
            previous.filter((item) => item.id !== deleteRecord.id)
        );
        setDeleteRecord(null);
        notify("Content deleted successfully");
    };

    const uploadImage = (file) => {
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            notify("Please select a valid image");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            notify("Image must be below 5 MB");
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            updateField("img1", reader.result);
        };

        reader.readAsDataURL(file);
    };

    const field = (label, name, options = {}) => (
        <label className={`block text-sm font-medium text-slate-700 ${options.className || ""}`}>
            {label}
            <input
                className={input}
                value={edit[name] || ""}
                onChange={(event) => updateField(name, event.target.value)}
                placeholder={options.placeholder || `Enter ${label.toLowerCase()}`}
            />
        </label>
    );

    const area = (label, name, rows = 4) => (
        <label className="block text-sm font-medium text-slate-700">
            {label}
            <textarea
                rows={rows}
                className={`${input} resize-y`}
                value={edit[name] || ""}
                onChange={(event) => updateField(name, event.target.value)}
                placeholder={`Enter ${label.toLowerCase()}`}
            />
        </label>
    );

    // Editor
    if (edit) {
        return (
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setEdit(null)}
                            className="rounded-xl p-2.5 ring-1 ring-slate-200 hover:bg-slate-100"
                            aria-label="Back"
                        >
                            <Icon d="M15 18l-6-6 6-6" />
                        </button>

                        <div>
                            <h1 className="text-2xl font-bold">
                                {edit.id ? "Edit content" : "New content"}
                            </h1>
                            <p className="text-sm text-slate-500">
                                Manage {pageTitle.toLowerCase()} content.
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button
                            onClick={() => setEdit(null)}
                            className="rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                        >
                            Cancel
                        </button>

                        <button
                            onClick={save}
                            className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 hover:opacity-90"
                        >
                            {edit.id ? "Save changes" : "Create"}
                        </button>
                    </div>
                </div>

                <div className="grid items-start gap-6 xl:grid-cols-3">
                    <div className="space-y-6 xl:col-span-2">
                        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
                            <h2 className="mb-5 font-bold">Content Information</h2>

                            <div className="grid gap-5 sm:grid-cols-2">
                                {field("Title", "title", {
                                    className: "sm:col-span-2",
                                })}

                                <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                                    Slug
                                    <input
                                        className={input}
                                        value={edit.slug || ""}
                                        onChange={(event) => {
                                            setSlugTouched(true);
                                            updateField(
                                                "slug",
                                                slugify(event.target.value)
                                            );
                                        }}
                                        placeholder="auto-generated-from-title"
                                    />
                                </label>

                                {area("Short Text", "text", 3)}
                                {area("Description 1", "desc1", 5)}
                                {area("Description 2", "desc2", 5)}
                                {area("Description 3", "desc3", 5)}
                            </div>
                        </section>
                    </div>

                    <div className="space-y-6">
                        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
                            <h2 className="font-bold">Publish</h2>

                            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                                {["draft", "published"].map((status) => (
                                    <button
                                        key={status}
                                        onClick={() => updateField("status", status)}
                                        className={`rounded-lg py-2 text-sm font-semibold capitalize transition ${
                                            edit.status === status
                                                ? "bg-white text-indigo-700 shadow"
                                                : "text-slate-500"
                                        }`}
                                    >
                                        {status}
                                    </button>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
                            <h2 className="mb-4 font-bold">{imageLabel}</h2>

                            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center transition hover:border-indigo-400">
                                {edit.img1 ? (
                                    <img
                                        src={edit.img1}
                                        alt="Preview"
                                        className="max-h-48 w-full rounded-lg object-cover"
                                    />
                                ) : (
                                    <>
                                        <Icon
                                            d="M4 16l4-4 4 4 4-6 4 6M4 20h16M4 4h16v16H4z"
                                            className="h-10 w-10 text-slate-400"
                                        />
                                        <p className="mt-3 text-sm font-semibold text-slate-600">
                                            Upload image
                                        </p>
                                        <p className="mt-1 text-xs text-slate-400">
                                            JPG, PNG or WEBP · Max 5 MB
                                        </p>
                                    </>
                                )}

                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    className="hidden"
                                    onChange={(event) =>
                                        uploadImage(event.target.files?.[0])
                                    }
                                />
                            </label>

                            {edit.img1 && (
                                <button
                                    onClick={() => updateField("img1", "")}
                                    className="mt-3 text-sm font-semibold text-rose-600 hover:underline"
                                >
                                    Remove image
                                </button>
                            )}
                        </section>
                    </div>
                </div>

                {toast && (
                    <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-xl">
                        {toast}
                    </div>
                )}
            </div>
        );
    }

    // List
    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold">{pageTitle}</h1>
                    <p className="text-slate-500">
                        {description || `${records.length} content records`}
                    </p>
                </div>

                <button
                    onClick={() => openEditor()}
                    className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 hover:opacity-90"
                >
                    + Add Content
                </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="inline-flex rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200">
                    {[
                        ["all", "All", records.length],
                        ["published", "Published", count("published")],
                        ["draft", "Drafts", count("draft")],
                    ].map(([key, label, number]) => (
                        <button
                            key={key}
                            onClick={() => setFilter(key)}
                            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                                filter === key
                                    ? "bg-indigo-600 text-white shadow"
                                    : "text-slate-600 hover:bg-slate-100"
                            }`}
                        >
                            {label}
                            <span className="ml-1 opacity-70">{number}</span>
                        </button>
                    ))}
                </div>

                <div className="relative w-full sm:w-72">
                    <Icon
                        d="M21 21l-4.3-4.3M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                        className="absolute left-3 top-2.5 h-5 w-5 text-slate-400"
                    />
                    <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search content"
                        className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                    />
                </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map((record, index) => (
                    <article
                        key={record.id}
                        className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-xl"
                    >
                        <div className="relative aspect-[16/9] overflow-hidden">
                            {record.img1 ? (
                                <img
                                    src={record.img1}
                                    alt={record.title}
                                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                />
                            ) : (
                                <div
                                    className={`grid h-full w-full place-items-center bg-gradient-to-br ${
                                        tints[index % tints.length]
                                    } text-4xl font-extrabold text-white/80`}
                                >
                                    {record.title?.[0] || "C"}
                                </div>
                            )}

                            <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-indigo-700">
                                {record.status === "published" ? "Published" : "Draft"}
                            </span>
                        </div>

                        <div className="flex flex-1 flex-col p-5">
                            <h3 className="line-clamp-2 text-lg font-bold leading-snug">
                                {record.title}
                            </h3>

                            <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-500">
                                {record.text || record.desc1 || "No description added."}
                            </p>

                            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                                <span className="text-xs text-slate-500">
                                    {record.created_at
                                        ? formatDate(record.created_at)
                                        : "Static content"}
                                </span>

                                <div className="flex gap-1">
                                    <button
                                        onClick={() => openEditor(record)}
                                        className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50"
                                        aria-label="Edit"
                                    >
                                        <Icon
                                            d="M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16v4z"
                                            className="h-4 w-4"
                                        />
                                    </button>

                                    <button
                                        onClick={() => setDeleteRecord(record)}
                                        className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                                        aria-label="Delete"
                                    >
                                        <Icon
                                            d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12M9 7V4h6v3"
                                            className="h-4 w-4"
                                        />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </article>
                ))}
            </div>

            {!filtered.length && (
                <div className="rounded-2xl bg-white py-20 text-center text-slate-500 ring-1 ring-slate-200">
                    No content found.
                </div>
            )}

            {deleteRecord && (
                <div
                    className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4"
                    onClick={() => setDeleteRecord(null)}
                >
                    <div
                        className="w-full max-w-sm rounded-2xl bg-white p-7 text-center shadow-2xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-rose-100 text-rose-600">
                            <Icon
                                d="M4 7h16M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12M9 7V4h6v3"
                                className="h-7 w-7"
                            />
                        </div>

                        <h3 className="mt-4 text-lg font-bold">
                            Delete this content?
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                            "{deleteRecord.title}" will be removed from this page.
                        </p>

                        <div className="mt-6 flex gap-3">
                            <button
                                onClick={() => setDeleteRecord(null)}
                                className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={remove}
                                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {toast && (
                <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-xl">
                    {toast}
                </div>
            )}
        </div>
    );
}
