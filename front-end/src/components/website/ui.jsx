
"use client";

import { useState } from "react";

export function Card({ children, className = "" }) {
    return (
        <div className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
            {children}
        </div>
    );
}

export function TextField({
    label,
    value,
    onChange,
    placeholder = "",
    type = "text",
    full = false,
    error = "",
}) {
    return (
        <div className={`space-y-2 ${full ? "md:col-span-2" : ""}`}>
            <label className="text-sm font-semibold text-slate-700">
                {label}
            </label>

            <input
                type={type}
                value={value ?? ""}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className={`w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none transition
                    ${
                        error
                            ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-100"
                            : "border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    }`}
            />

            {error && (
                <p className="text-xs font-medium text-red-600">
                    {error}
                </p>
            )}
        </div>
    );
}

export function AreaField({
    label,
    value,
    onChange,
    rows = 4,
    full = false,
    error = "",
}) {
    return (
        <div className={`space-y-2 ${full ? "md:col-span-2" : ""}`}>
            <label className="text-sm font-semibold text-slate-700">
                {label}
            </label>

            <textarea
                rows={rows}
                value={value ?? ""}
                onChange={(e) => onChange(e.target.value)}
                className={`w-full resize-y rounded-xl border px-4 py-3 text-sm outline-none transition
                    ${
                        error
                            ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-100"
                            : "border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    }`}
            />

            {error && (
                <p className="text-xs font-medium text-red-600">
                    {error}
                </p>
            )}
        </div>
    );
}

export function Switch({ label, checked, onChange }) {
    return (
        <label className="flex cursor-pointer items-center gap-3">
            <button
                type="button"
                role="switch"
                aria-checked={Boolean(checked)}
                onClick={() => onChange(checked ? 0 : 1)}
                className={`relative h-6 w-11 rounded-full transition ${
                    checked ? "bg-indigo-600" : "bg-slate-300"
                }`}
            >
                <span
                    className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                        checked ? "left-6" : "left-1"
                    }`}
                />
            </button>

            <span className="text-sm font-medium text-slate-700">
                {label}
            </span>
        </label>
    );
}

export function Photo({ src, alt = "Preview" }) {
    if (!src) return null;

    return (
        <img
            src={src}
            alt={alt}
            className="max-h-48 rounded-xl object-cover"
        />
    );
}

export function SectionLabel({ children }) {
    return (
        <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-600">
            {children}
        </h3>
    );
}

export function Paras({ values = [], onChange }) {
    return (
        <div className="space-y-4">
            {values.map((value, index) => (
                <AreaField
                    key={index}
                    label={`Description ${index + 1}`}
                    value={value}
                    onChange={(nextValue) => {
                        const updated = [...values];
                        updated[index] = nextValue;
                        onChange(updated);
                    }}
                />
            ))}
        </div>
    );
}

export function EditorLayout({
    title,
    subtitle,
    children,
    onSave,
    onDelete,
}) {
    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    {title && (
                        <h2 className="text-xl font-bold text-slate-900">
                            {title}
                        </h2>
                    )}

                    {subtitle && (
                        <p className="mt-1 text-sm text-slate-500">
                            {subtitle}
                        </p>
                    )}
                </div>

                <div className="flex gap-2">
                    {onDelete && (
                        <button
                            type="button"
                            onClick={onDelete}
                            className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                        >
                            Delete
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onSave}
                        className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                        Save Changes
                    </button>
                </div>
            </div>

            {children}
        </div>
    );
}

export function RecordBar({
    list = [],
    index = 0,
    label,
    onSelect,
    onAdd,
}) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            {list.map((record, i) => (
                <button
                    key={record.id ?? i}
                    type="button"
                    onClick={() => onSelect(i)}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                        index === i
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                >
                    {label
                        ? label(record) || `Record ${i + 1}`
                        : `Record ${i + 1}`}
                </button>
            ))}

            <button
                type="button"
                onClick={onAdd}
                className="rounded-xl border border-dashed border-indigo-300 px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
            >
                + Add Record
            </button>
        </div>
    );
}

export function useRecords(initialRecords = [], blankRecord = {}) {
    const [list, setList] = useState(() =>
        initialRecords.length
            ? initialRecords.map((record) => ({ ...record }))
            : [{ ...blankRecord }]
    );

    const [index, setIndex] = useState(0);

    const rec = list[index] || { ...blankRecord };

    const patch = (field, value) => {
        setList((previous) =>
            previous.map((record, i) =>
                i === index
                    ? { ...record, [field]: value }
                    : record
            )
        );
    };

    const select = (nextIndex) => {
        if (
            Number.isInteger(nextIndex) &&
            nextIndex >= 0 &&
            nextIndex < list.length
        ) {
            setIndex(nextIndex);
        }
    };

    const add = () => {
        setList((previous) => [
            ...previous,
            { ...blankRecord },
        ]);

        setIndex((previous) => previous + 1);
    };

    const remove = () => {
        if (list.length <= 1) return false;

        setList((previous) =>
            previous.filter((_, i) => i !== index)
        );

        setIndex((previous) => Math.max(0, previous - 1));

        return true;
    };

    return {
        list,
        index,
        rec,
        patch,
        select,
        add,
        remove,
        setList,
    };
}
