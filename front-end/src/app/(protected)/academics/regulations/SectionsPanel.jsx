
"use client";

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";

import {
  UsersRound,
  GraduationCap,
  Plus,
  Search,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Layers3,
  Pencil,
  X,
  Save,
  Power,
  Info,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const API_URL = `${API_BASE}/api/academics/admin`;

const emptyForm = {
  program_id: "",
  section_name: "",
  description: "",
};

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10 disabled:cursor-not-allowed disabled:bg-slate-100";

const isActive = (item) =>
  Number(item.is_active) === 1;

// ==========================================
// AUTHENTICATED API REQUEST
// ==========================================

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem("admin_token");

  if (!token) {
    throw new Error(
      "Admin session not found. Please log in again."
    );
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,

    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },

    cache: "no-store",
  });

  const result = await response
    .json()
    .catch(() => ({}));

  if (!response.ok || result.success !== true) {
    throw new Error(
      result.message ||
        `Request failed (${response.status}).`
    );
  }

  return result;
}

// ==========================================
// SUMMARY CARD
// ==========================================

function SummaryCard({
  icon: Icon,
  label,
  value,
  description,
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-[#075e59]/10 bg-white p-4">

      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#075e59]/10 text-[#075e59]">
        <Icon size={23} />
      </div>

      <div className="min-w-0">

        <p className="text-xs font-semibold text-slate-500">
          {label}
        </p>

        <p className="mt-0.5 text-2xl font-extrabold text-[#075e59]">
          {value}
        </p>

        <p className="mt-0.5 text-[11px] text-slate-400">
          {description}
        </p>

      </div>

    </div>
  );
}

// ==========================================
// MAIN SECTIONS PANEL
// ==========================================

export default function SectionsPanel() {
  const formRef = useRef(null);

  const [programs, setPrograms] = useState([]);
  const [sections, setSections] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [search, setSearch] = useState("");
  const [programFilter, setProgramFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // LOAD DATABASE RECORDS
  // ==========================================

  const loadData = useCallback(async (signal) => {
    setLoading(true);

    try {
      const result = await apiRequest(
        "/master-data",
        { signal }
      );

      if (signal?.aborted) return false;

      setPrograms(result.data?.programs || []);
      setSections(result.data?.sections || []);

      return true;
    } catch (err) {
      if (signal?.aborted) return false;

      setError(
        err.message ||
          "Unable to load student sections."
      );

      return false;
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    loadData(controller.signal);

    return () => controller.abort();
  }, [loadData]);

  // ==========================================
  // DYNAMIC PROGRAMS
  // ==========================================

  const activePrograms = useMemo(
    () => programs.filter(isActive),
    [programs]
  );

  const programMap = useMemo(
    () =>
      new Map(
        programs.map((program) => [
          String(program.id),
          program,
        ])
      ),
    [programs]
  );

  const getProgramName = (programId) =>
    programMap.get(String(programId))
      ?.program_name || "Unknown Program";

  // ==========================================
  // SUMMARY COUNTS
  // ==========================================

  const activeCount = sections.filter(isActive).length;

  const inactiveCount =
    sections.length - activeCount;

  const configuredPrograms = new Set(
    sections
      .filter(isActive)
      .map((section) => String(section.program_id))
  ).size;

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredSections = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return sections
      .filter((section) => {
        const programName =
          programMap.get(String(section.program_id))
            ?.program_name || "";

        const searchable = [
          section.section_name,
          section.description,
          programName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesSearch =
          !keyword || searchable.includes(keyword);

        const matchesProgram =
          !programFilter ||
          String(section.program_id) === programFilter;

        const matchesStatus =
          statusFilter === "all" ||
          (statusFilter === "active" && isActive(section)) ||
          (statusFilter === "inactive" && !isActive(section));

        return (
          matchesSearch &&
          matchesProgram &&
          matchesStatus
        );
      })
      .sort((a, b) => {
        const programA =
          programMap.get(String(a.program_id))
            ?.program_name || "";

        const programB =
          programMap.get(String(b.program_id))
            ?.program_name || "";

        return (
          programA.localeCompare(programB) ||
          String(a.section_name).localeCompare(
            String(b.section_name),
            undefined,
            { numeric: true }
          )
        );
      });
  }, [
    sections,
    search,
    programFilter,
    statusFilter,
    programMap,
  ]);

  // ==========================================
  // FORM CHANGE
  // ==========================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  const resetForm = () => {
    setForm({ ...emptyForm });
    setEditingId(null);
  };

  // ==========================================
  // EDIT SECTION
  // ==========================================

  const handleEdit = (section) => {
    setEditingId(section.id);

    setForm({
      program_id: String(section.program_id),
      section_name: section.section_name || "",
      description: section.description || "",
    });

    setError("");
    setSuccess("");

    formRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  // ==========================================
  // CREATE OR UPDATE SECTION
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving || updatingId !== null) return;

    setError("");
    setSuccess("");

    const sectionName = form.section_name.trim();
    const description = form.description.trim();

    if (!form.program_id) {
      setError("Please select a degree program.");
      return;
    }

    if (!sectionName || sectionName.length > 100) {
      setError(
        "Enter a valid section name (maximum 100 characters)."
      );
      return;
    }

    if (description.length > 500) {
      setError(
        "Description must not exceed 500 characters."
      );
      return;
    }

    const duplicate = sections.some(
      (section) =>
        String(section.program_id) === form.program_id &&
        String(section.section_name)
          .trim()
          .toLowerCase() === sectionName.toLowerCase() &&
        String(section.id) !== String(editingId)
    );

    if (duplicate) {
      setError(
        `Section "${sectionName}" already exists for this program.`
      );
      return;
    }

    try {
      setSaving(true);

      const result = await apiRequest(
        editingId
          ? `/sections/${editingId}`
          : "/sections",
        {
          method: editingId ? "PUT" : "POST",

          body: JSON.stringify({
            program_id: Number(form.program_id),
            section_name: sectionName,
            description: description || null,
          }),
        }
      );

      resetForm();

      setSuccess(
        result.message ||
          "Section saved successfully."
      );

      await loadData();

    } catch (err) {
      setError(
        err.message ||
          "Unable to save section."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // ACTIVATE / DEACTIVATE
  // ==========================================

  const handleStatusChange = async (section) => {
    if (saving || updatingId !== null) return;

    const nextStatus = !isActive(section);

    const action = nextStatus
      ? "activate"
      : "deactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} Section "${section.section_name}" for ${getProgramName(section.program_id)}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setUpdatingId(section.id);

    try {
      const result = await apiRequest(
        `/sections/${section.id}/status`,
        {
          method: "PATCH",

          body: JSON.stringify({
            is_active: nextStatus ? 1 : 0,
          }),
        }
      );

      setSuccess(
        result.message ||
          "Section status updated successfully."
      );

      await loadData();

    } catch (err) {
      setError(
        err.message ||
          "Unable to update section status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const busy =
    loading || saving || updatingId !== null;

  return (
    <div className="min-w-0 space-y-5">

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

        <SummaryCard
          icon={Layers3}
          label="Total Sections"
          value={sections.length}
          description="All configured sections"
        />

        <SummaryCard
          icon={CheckCircle2}
          label="Active Sections"
          value={activeCount}
          description="Available for student allocation"
        />

        <SummaryCard
          icon={Power}
          label="Inactive Sections"
          value={inactiveCount}
          description="Unavailable for new allocation"
        />

        <SummaryCard
          icon={GraduationCap}
          label="Configured Programs"
          value={configuredPrograms}
          description="Programs with active sections"
        />

      </div>

      {/* ALERT MESSAGES */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={19} className="shrink-0" />

          <p className="flex-1">{error}</p>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          <CheckCircle2 size={19} className="shrink-0" />

          <p className="flex-1">{success}</p>

          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* ADD / EDIT SECTION FORM */}

      <div
        ref={formRef}
        className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#075e59]/10 bg-white shadow-sm"
      >

        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">

          <div className="flex items-center gap-3">

            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#075e59]/10 text-[#075e59]">
              {editingId ? (
                <Pencil size={19} />
              ) : (
                <Plus size={22} />
              )}
            </div>

            <div>
              <h3 className="font-extrabold text-[#075e59]">
                {editingId
                  ? "Edit Student Section"
                  : "Add New Section"}
              </h3>

              <p className="mt-0.5 text-xs text-slate-500">
                Configure classroom sections for degree programs.
              </p>
            </div>

          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              disabled={busy}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              aria-label="Cancel editing"
            >
              <X size={20} />
            </button>
          )}

        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 p-5"
        >

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

            {/* DEGREE PROGRAM */}

            <div>
              <label
                htmlFor="section-program"
                className="mb-2 block text-xs font-bold text-slate-600"
              >
                Degree Program
                <span className="ml-1 text-red-500">*</span>
              </label>

              <select
                id="section-program"
                name="program_id"
                value={form.program_id}
                onChange={handleChange}
                disabled={busy || Boolean(editingId)}
                required
                className={inputClass}
              >
                <option value="">
                  Select Degree Program
                </option>

                {editingId &&
                  !activePrograms.some(
                    (program) =>
                      String(program.id) === form.program_id
                  ) && (
                    <option value={form.program_id}>
                      {getProgramName(form.program_id)}
                    </option>
                  )}

                {activePrograms.map((program) => (
                  <option
                    key={program.id}
                    value={program.id}
                  >
                    {program.program_name}
                    {program.program_code
                      ? ` (${program.program_code})`
                      : ""}
                  </option>
                ))}
              </select>

              {editingId && (
                <p className="mt-1 text-[11px] text-slate-400">
                  The existing degree program cannot be changed.
                </p>
              )}
            </div>

            {/* SECTION NAME */}

            <div>
              <label
                htmlFor="section-name"
                className="mb-2 block text-xs font-bold text-slate-600"
              >
                Section Name
                <span className="ml-1 text-red-500">*</span>
              </label>

              <input
                id="section-name"
                name="section_name"
                value={form.section_name}
                onChange={handleChange}
                placeholder="Example: A, B, C"
                maxLength={100}
                disabled={busy}
                required
                className={inputClass}
              />
            </div>

          </div>

          {/* DESCRIPTION */}

          <div>
            <label
              htmlFor="section-description"
              className="mb-2 block text-xs font-bold text-slate-600"
            >
              Description
              <span className="ml-1 font-normal text-slate-400">
                (Optional)
              </span>
            </label>

            <textarea
              id="section-description"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Enter section description..."
              maxLength={500}
              rows={3}
              disabled={busy}
              className="w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm text-slate-700 outline-none focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10 disabled:bg-slate-100"
            />
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-[#f5f1e7] p-3 text-xs leading-relaxed text-[#075e59]">

            <Info size={16} className="mt-0.5 shrink-0" />

            <p>
              Sections are configured separately for each degree program.
              Active sections are available in student registration,
              bulk upload and student academic information.
            </p>

          </div>

          {/* FORM BUTTONS */}

          <div className="flex flex-wrap justify-end gap-2">

            <button
              type="button"
              onClick={resetForm}
              disabled={busy}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              {editingId ? "Cancel" : "Reset"}
            </button>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#075e59] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#054b47] disabled:cursor-not-allowed disabled:opacity-60"
            >

              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : editingId ? (
                <Save size={17} />
              ) : (
                <Plus size={18} />
              )}

              {saving
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Add Section"}

            </button>

          </div>

        </form>

      </div>

      {/* CONFIGURED SECTIONS */}

      <div className="overflow-hidden rounded-2xl border border-[#075e59]/10 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">

          <div className="flex items-center gap-3">

            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#075e59]/10 text-[#075e59]">
              <UsersRound size={20} />
            </div>

            <div>
              <h3 className="font-extrabold text-[#075e59]">
                Configured Sections
              </h3>

              <p className="mt-0.5 text-xs text-slate-500">
                Manage all program-wise student sections.
              </p>
            </div>

          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setError("");
              setSuccess("");
              loadData();
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#075e59]/15 px-3 py-2 text-xs font-bold text-[#075e59] hover:bg-[#075e59]/5 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

        </div>

        {/* SEARCH AND FILTERS */}

        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-4 md:grid-cols-3">

          <div className="relative">

            <Search
              size={17}
              className="absolute left-3 top-3.5 text-slate-400"
            />

            <input
              type="search"
              aria-label="Search sections"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search sections..."
              className={`${inputClass} pl-10`}
            />

          </div>

          <select
            aria-label="Filter by degree program"
            value={programFilter}
            onChange={(event) =>
              setProgramFilter(event.target.value)
            }
            className={inputClass}
          >
            <option value="">All Degree Programs</option>

            {programs.map((program) => (
              <option
                key={program.id}
                value={program.id}
              >
                {program.program_name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
            className={inputClass}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

        </div>

        {/* TABLE */}

        {loading ? (

          <div className="flex flex-col items-center justify-center gap-3 py-16 text-[#075e59]">
            <Loader2 size={28} className="animate-spin" />

            <p className="text-sm font-medium">
              Loading student sections...
            </p>
          </div>

        ) : filteredSections.length === 0 ? (

          <div className="flex flex-col items-center justify-center px-4 py-16 text-center">

            <div className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[#075e59]/10 text-[#075e59]">
              <Layers3 size={30} />
            </div>

            <h4 className="font-bold text-slate-700">
              No sections found
            </h4>

            <p className="mt-1 text-sm text-slate-500">
              Create a section or change your search filters.
            </p>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setProgramFilter("");
                setStatusFilter("all");
              }}
              className="mt-3 text-xs font-bold text-[#075e59] hover:underline"
            >
              Clear Filters
            </button>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full min-w-[750px] text-left">

              <thead className="border-b border-[#075e59]/10 bg-[#f5f1e7]">

                <tr className="text-xs font-extrabold uppercase tracking-wide text-[#075e59]">

                  <th className="px-5 py-3">S.No</th>

                  <th className="px-5 py-3">
                    Degree Program
                  </th>

                  <th className="px-5 py-3">
                    Section
                  </th>

                  <th className="px-5 py-3">
                    Description
                  </th>

                  <th className="px-5 py-3">
                    Status
                  </th>

                  <th className="px-5 py-3 text-right">
                    Actions
                  </th>

                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {filteredSections.map((section, index) => (
                  <tr
                    key={section.id}
                    className="transition hover:bg-slate-50/70"
                  >

                    <td className="px-5 py-4 text-sm text-slate-500">
                      {index + 1}
                    </td>

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-3">

                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#075e59]/10 text-[#075e59]">
                          <GraduationCap size={18} />
                        </div>

                        <div>
                          <p className="text-sm font-bold text-slate-700">
                            {getProgramName(section.program_id)}
                          </p>

                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {programMap.get(
                              String(section.program_id)
                            )?.program_code || ""}
                          </p>
                        </div>

                      </div>

                    </td>

                    <td className="px-5 py-4">

                      <span className="inline-flex min-w-9 items-center justify-center rounded-lg bg-[#075e59]/10 px-3 py-1.5 text-sm font-extrabold text-[#075e59]">
                        {section.section_name}
                      </span>

                    </td>

                    <td className="max-w-[250px] break-words px-5 py-4 text-xs text-slate-500">
                      {section.description || "—"}
                    </td>

                    <td className="px-5 py-4">

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
                          isActive(section)
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isActive(section)
                              ? "bg-emerald-500"
                              : "bg-slate-400"
                          }`}
                        />

                        {isActive(section)
                          ? "Active"
                          : "Inactive"}

                      </span>

                    </td>

                    <td className="px-5 py-4">

                      <div className="flex items-center justify-end gap-2">

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleEdit(section)}
                          title="Edit Section"
                          aria-label={`Edit section ${section.section_name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#075e59]/15 text-[#075e59] transition hover:bg-[#075e59] hover:text-white disabled:opacity-50"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleStatusChange(section)
                          }
                          title={
                            isActive(section)
                              ? "Deactivate Section"
                              : "Activate Section"
                          }
                          aria-label={
                            isActive(section)
                              ? `Deactivate section ${section.section_name}`
                              : `Activate section ${section.section_name}`
                          }
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition disabled:opacity-50 ${
                            isActive(section)
                              ? "border-red-100 text-red-600 hover:bg-red-50"
                              : "border-emerald-100 text-emerald-600 hover:bg-emerald-50"
                          }`}
                        >

                          {updatingId === section.id ? (
                            <Loader2
                              size={16}
                              className="animate-spin"
                            />
                          ) : (
                            <Power size={16} />
                          )}

                        </button>

                      </div>

                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>

        )}

        {/* TABLE FOOTER */}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3">

          <p className="text-xs font-medium text-slate-500">
            Showing {filteredSections.length} of {sections.length} sections
          </p>

          <p className="text-[11px] text-slate-400">
            Program-wise classroom management
          </p>

        </div>

      </div>

    </div>
  );
}
