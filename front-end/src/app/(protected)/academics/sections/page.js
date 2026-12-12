"use client";

import { useEffect, useState, useCallback } from "react";
import {
    Layers,
    Plus,
    Search,
    RefreshCw,
    GraduationCap,
    CheckCircle2,
    AlertCircle,
    Loader2,
} from "lucide-react";

import api from "@/lib/axios";

const initialForm = {
    program_id: "",
    section_name: "",
    description: "",
};

const inputClass =
    "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10";

export default function SectionsPage() {
    const [programs, setPrograms] = useState([]);
    const [sections, setSections] = useState([]);

    const [form, setForm] = useState(initialForm);
    const [search, setSearch] = useState("");
    const [programFilter, setProgramFilter] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                "/academics/admin/master-data"
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message ||
                    "Unable to load sections."
                );
            }

            const data = response.data.data || {};

            setPrograms(data.programs || []);
            setSections(data.sections || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load sections."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (saving) return;

        setError("");
        setSuccess("");

        const sectionName = form.section_name
            .trim()
            .toUpperCase();

        if (!form.program_id || !sectionName) {
            setError(
                "Select a degree program and enter a section name."
            );
            return;
        }

        const existing = sections.find(
            (section) =>
                Number(section.program_id) ===
                    Number(form.program_id) &&
                String(section.section_name)
                    .trim()
                    .toUpperCase() === sectionName
        );

        if (existing) {
            setError(
                "This section already exists for the selected program."
            );
            return;
        }

        try {
            setSaving(true);

            const response = await api.post(
                "/academics/admin/sections",
                {
                    program_id: Number(form.program_id),
                    section_name: sectionName,
                    description: form.description.trim(),
                }
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message ||
                    "Unable to create section."
                );
            }

            setSuccess(
                response.data.message ||
                "Section created successfully."
            );

            setForm((previous) => ({
                ...initialForm,
                program_id: previous.program_id,
            }));

            await loadData();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to create section."
            );
        } finally {
            setSaving(false);
        }
    };

    const getProgramName = (programId) => {
        return (
            programs.find(
                (program) =>
                    Number(program.id) === Number(programId)
            )?.program_name || "—"
        );
    };

    const activePrograms = programs.filter(
        (program) =>
            program.is_active === undefined ||
            Number(program.is_active) === 1
    );

    const activeSections = sections.filter(
        (section) => Number(section.is_active) === 1
    );

    const filteredSections = sections.filter((section) => {
        const matchesProgram =
            !programFilter ||
            Number(section.program_id) === Number(programFilter);

        const searchText = search.trim().toLowerCase();

        const matchesSearch = [
            section.section_name,
            section.description,
            getProgramName(section.program_id),
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(searchText);

        return matchesProgram && matchesSearch;
    });

    return (
        <div className="space-y-5">

            {/* PAGE HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="mb-1 text-sm text-gray-500">
                        Academic Setup / Sections
                    </p>

                    <h1 className="text-2xl font-bold text-[#075e59]">
                        Section Management
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Create and manage program-wise student sections.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadData}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#075e59] disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            {/* SUMMARY */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                    {
                        title: "Total Sections",
                        value: sections.length,
                        icon: Layers,
                    },
                    {
                        title: "Active Sections",
                        value: activeSections.length,
                        icon: CheckCircle2,
                    },
                    {
                        title: "Degree Programs",
                        value: activePrograms.length,
                        icon: GraduationCap,
                    },
                ].map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.title}
                            className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-4"
                        >
                            <div className="rounded-xl bg-[#075e59]/10 p-3 text-[#075e59]">
                                <Icon size={22} />
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase text-gray-500">
                                    {item.title}
                                </p>

                                <p className="mt-1 text-2xl font-bold text-[#075e59]">
                                    {item.value}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* MESSAGES */}

            {error && (
                <div
                    role="alert"
                    className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}

            {success && (
                <div
                    role="status"
                    className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
                >
                    <CheckCircle2 size={18} />
                    {success}
                </div>
            )}

            {/* ADD SECTION FORM */}

            <div className="rounded-xl border border-gray-200 bg-white">
                <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
                    <Plus size={20} className="text-[#075e59]" />

                    <h2 className="font-bold text-[#075e59]">
                        Add New Section
                    </h2>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-4 p-5"
                >
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Degree Program *
                            </label>

                            <select
                                name="program_id"
                                value={form.program_id}
                                onChange={handleChange}
                                className={inputClass}
                                required
                            >
                                <option value="">
                                    Select Degree Program
                                </option>

                                {activePrograms.map((program) => (
                                    <option
                                        key={program.id}
                                        value={program.id}
                                    >
                                        {program.program_name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Section Name *
                            </label>

                            <input
                                type="text"
                                name="section_name"
                                value={form.section_name}
                                onChange={handleChange}
                                placeholder="Example: B"
                                maxLength={30}
                                className={inputClass}
                                required
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Description
                            </label>

                            <input
                                type="text"
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                placeholder="Example: Section B"
                                maxLength={255}
                                className={inputClass}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3">

                        <button
                            type="button"
                            onClick={() => setForm(initialForm)}
                            className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600"
                        >
                            Reset
                        </button>

                        <button
                            type="submit"
                            disabled={saving || loading}
                            className="flex items-center gap-2 rounded-lg bg-[#075e59] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#064b47] disabled:opacity-50"
                        >
                            {saving ? (
                                <Loader2
                                    size={17}
                                    className="animate-spin"
                                />
                            ) : (
                                <Plus size={17} />
                            )}

                            {saving ? "Saving..." : "Add Section"}
                        </button>
                    </div>
                </form>
            </div>

            {/* SECTIONS LIST */}

            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">

                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-5">

                    <div>
                        <h2 className="font-bold text-[#075e59]">
                            Configured Sections
                        </h2>

                        <p className="mt-1 text-xs text-gray-500">
                            {filteredSections.length} section(s) found
                        </p>
                    </div>

                    <div className="flex w-full flex-wrap gap-3 sm:w-auto">

                        <div className="relative flex-1">
                            <Search
                                size={16}
                                className="absolute left-3 top-3 text-gray-400"
                            />

                            <input
                                type="text"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search sections..."
                                className={`${inputClass} pl-9`}
                            />
                        </div>

                        <select
                            value={programFilter}
                            onChange={(event) =>
                                setProgramFilter(event.target.value)
                            }
                            className={`${inputClass} sm:w-56`}
                        >
                            <option value="">
                                All Programs
                            </option>

                            {programs.map((program) => (
                                <option
                                    key={program.id}
                                    value={program.id}
                                >
                                    {program.program_name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">

                    <table className="w-full min-w-[650px] text-left text-sm">

                        <thead className="bg-[#f5f1e7] text-xs uppercase text-[#075e59]">
                            <tr>
                                <th className="px-5 py-3">S.No</th>
                                <th className="px-5 py-3">Degree Program</th>
                                <th className="px-5 py-3">Section</th>
                                <th className="px-5 py-3">Description</th>
                                <th className="px-5 py-3">Status</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">

                            {loading ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="p-12 text-center text-gray-500"
                                    >
                                        <Loader2
                                            size={24}
                                            className="mx-auto mb-2 animate-spin text-[#075e59]"
                                        />
                                        Loading sections...
                                    </td>
                                </tr>
                            ) : filteredSections.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="p-12 text-center text-gray-500"
                                    >
                                        <Layers
                                            size={30}
                                            className="mx-auto mb-3 text-gray-300"
                                        />

                                        No sections found.
                                    </td>
                                </tr>
                            ) : (
                                filteredSections.map((section, index) => (
                                    <tr
                                        key={section.id}
                                        className="transition hover:bg-gray-50"
                                    >
                                        <td className="px-5 py-4 text-gray-500">
                                            {index + 1}
                                        </td>

                                        <td className="px-5 py-4 font-medium text-gray-800">
                                            {getProgramName(section.program_id)}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className="rounded-md bg-[#075e59]/10 px-3 py-1 font-bold text-[#075e59]">
                                                {section.section_name}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4 text-gray-600">
                                            {section.description || "—"}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={
                                                    Number(section.is_active) === 1
                                                        ? "rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700"
                                                        : "rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600"
                                                }
                                            >
                                                {Number(section.is_active) === 1
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}

                        </tbody>
                    </table>
                </div>
            </div>

            {/* INFORMATION */}

            <div className="flex items-start gap-3 rounded-xl border border-[#075e59]/10 bg-[#075e59]/5 p-4">
                <AlertCircle
                    size={19}
                    className="mt-0.5 shrink-0 text-[#075e59]"
                />

                <div>
                    <p className="text-sm font-semibold text-[#075e59]">
                        Student Registration
                    </p>

                    <p className="mt-1 text-sm leading-relaxed text-gray-600">
                        Create sections before assigning them to students.
                        During Excel bulk registration, enter the exact
                        section name configured for the selected degree
                        program. Leave the section field empty if no
                        section is required.
                    </p>
                </div>
            </div>

        </div>
    );
}