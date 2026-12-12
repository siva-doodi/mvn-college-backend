
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  Plus,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  Link2,
  Save,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
)
  .replace(/\/$/, "")
  .replace(/\/api$/, "");

const API = `${API_BASE}/api/academics/admin`;

// ==========================================
// COMMON STYLES
// ==========================================

const inputClass =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10 disabled:bg-slate-100";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-slate-600";

const primaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#075e59] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#054a46] disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#075e59] transition hover:bg-slate-50 disabled:opacity-50";

const cardClass =
  "min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm";

const initialRegulation = {
  regulation_code: "",
  regulation_name: "",
  description: "",
  effective_from: "",
};

const initialMapping = {
  program_id: "",
  academic_session_id: "",
  regulation_id: "",
};

const initialData = {
  programs: [],
  sessions: [],
  regulations: [],
  programRegulations: [],
};

// ==========================================
// API REQUEST
// ==========================================

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem("admin_token");

  if (!token) {
    throw new Error(
      "Admin session expired. Please log in again."
    );
  }

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
      ...options.headers,
    },
    cache: "no-store",
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || !result.success) {
    throw new Error(
      result.message ||
        `Request failed (${response.status})`
    );
  }

  return result;
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function RegulationsPanel() {
  const [data, setData] = useState(initialData);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");

  const [showForm, setShowForm] = useState(false);

  const [regulation, setRegulation] =
    useState(initialRegulation);

  const [mapping, setMapping] =
    useState(initialMapping);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ========================================
  // LOAD DYNAMIC DATA
  // ========================================

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [masterResult, regulationResult] =
        await Promise.all([
          apiRequest("/bulk-marks/excel/master-data"),
          apiRequest("/master-data"),
        ]);

      const master = masterResult.data || {};

      setData({
        programs: master.programs || [],
        sessions: master.sessions || [],
        regulations:
          regulationResult.data?.regulations || [],
        programRegulations:
          master.programRegulations || [],
      });

      return true;
    } catch (err) {
      setError(
        err.message || "Unable to load academic data"
      );

      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeRegulations = data.regulations.filter(
    (item) => Number(item.is_active) === 1
  );

  // ========================================
  // FORM HANDLERS
  // ========================================

  function handleRegulationChange(event) {
    const { name, value } = event.target;

    setRegulation((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleMappingChange(event) {
    const { name, value } = event.target;

    setMapping((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  // ========================================
  // CREATE REGULATION
  // ========================================

  async function saveRegulation(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const code =
      regulation.regulation_code.trim().toUpperCase();

    const name =
      regulation.regulation_name.trim();

    if (!code || !name) {
      setError("Regulation code and name are required.");
      return;
    }

    setSaving("regulation");

    try {
      const result = await apiRequest("/regulations", {
        method: "POST",
        body: JSON.stringify({
          regulation_code: code,
          regulation_name: name,
          description: regulation.description.trim(),
          effective_from:
            regulation.effective_from || null,
        }),
      });

      setRegulation(initialRegulation);
      setShowForm(false);

      const refreshed = await loadData();

      setSuccess(
        refreshed
          ? result.message ||
              "Regulation created successfully."
          : "Regulation saved. Please refresh the list."
      );
    } catch (err) {
      setError(
        err.message || "Unable to create regulation"
      );
    } finally {
      setSaving("");
    }
  }

  // ========================================
  // CHECK EXISTING MAPPING
  // ========================================

  const alreadyMapped = data.programRegulations.some(
    (item) =>
      String(item.program_id) ===
        String(mapping.program_id) &&
      String(item.regulation_id) ===
        String(mapping.regulation_id) &&
      String(item.academic_session_id) ===
        String(mapping.academic_session_id)
  );

  // ========================================
  // SAVE PROGRAM REGULATION MAPPING
  // ========================================

  async function saveMapping(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      !mapping.program_id ||
      !mapping.academic_session_id ||
      !mapping.regulation_id
    ) {
      setError(
        "Select program, academic session and regulation."
      );
      return;
    }

    if (alreadyMapped) {
      setError("This regulation is already assigned.");
      return;
    }

    setSaving("mapping");

    try {
      const result = await apiRequest(
        "/program-regulations",
        {
          method: "POST",
          body: JSON.stringify({
            program_id: Number(mapping.program_id),
            regulation_id: Number(mapping.regulation_id),
            academic_session_id: Number(
              mapping.academic_session_id
            ),
          }),
        }
      );

      setMapping(initialMapping);

      const refreshed = await loadData();

      setSuccess(
        refreshed
          ? result.message ||
              "Regulation assigned successfully."
          : "Mapping saved. Please refresh the list."
      );
    } catch (err) {
      setError(
        err.message || "Unable to assign regulation"
      );
    } finally {
      setSaving("");
    }
  }

  // ========================================
  // DYNAMIC DISPLAY HELPERS
  // ========================================

  function getProgramName(id) {
    return (
      data.programs.find(
        (item) => String(item.id) === String(id)
      )?.program_name || `Program ${id}`
    );
  }

  function getSessionName(id) {
    return (
      data.sessions.find(
        (item) => String(item.id) === String(id)
      )?.session_name || `Session ${id}`
    );
  }

  function getRegulationName(id) {
    const item = data.regulations.find(
      (record) => String(record.id) === String(id)
    );

    return item
      ? `${item.regulation_code} - ${item.regulation_name}`
      : `Regulation ${id}`;
  }

  const unmappedPrograms = data.programs.filter(
    (program) =>
      !data.programRegulations.some(
        (item) =>
          String(item.program_id) === String(program.id)
      )
  );

  // ========================================
  // PAGE UI
  // ========================================

  return (
    <div className="min-w-0 space-y-4 pb-6">

      {/* COMPACT HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <h2 className="text-lg font-bold text-[#075e59]">
            Regulations & Program Mapping
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Create regulations and assign them to academic programs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">

          <button
            type="button"
            disabled={loading || Boolean(saving)}
            onClick={loadData}
            className={secondaryButton}
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            disabled={Boolean(saving)}
            onClick={() => {
              setShowForm(!showForm);
              setError("");
              setSuccess("");
            }}
            className={primaryButton}
          >
            {showForm ? (
              <X size={16} />
            ) : (
              <Plus size={16} />
            )}

            {showForm ? "Close" : "Add Regulation"}
          </button>

        </div>

      </div>

      {/* MESSAGES */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={17} className="shrink-0" />

          <span className="flex-1">{error}</span>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setError("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          <CheckCircle2 size={17} />

          <span className="flex-1">{success}</span>

          <button
            type="button"
            aria-label="Dismiss success"
            onClick={() => setSuccess("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* ADD REGULATION FORM */}

      {showForm && (
        <section className={`${cardClass} p-4`}>

          <h3 className="mb-4 text-sm font-bold text-[#075e59]">
            Create Academic Regulation
          </h3>

          <form onSubmit={saveRegulation}>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">

              <div>
                <label className={labelClass}>
                  Regulation Code *
                </label>

                <input
                  name="regulation_code"
                  value={regulation.regulation_code}
                  onChange={handleRegulationChange}
                  placeholder="e.g. R26"
                  maxLength={50}
                  required
                  className={`${inputClass} uppercase`}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Regulation Name *
                </label>

                <input
                  name="regulation_name"
                  value={regulation.regulation_name}
                  onChange={handleRegulationChange}
                  placeholder="Academic Regulation 2026"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Effective From
                </label>

                <input
                  type="date"
                  name="effective_from"
                  value={regulation.effective_from}
                  onChange={handleRegulationChange}
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2 xl:col-span-3">
                <label className={labelClass}>
                  Description
                </label>

                <textarea
                  name="description"
                  value={regulation.description}
                  onChange={handleRegulationChange}
                  placeholder="Optional description"
                  rows={2}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#075e59]"
                />
              </div>

            </div>

            <div className="mt-4 flex justify-end gap-2">

              <button
                type="button"
                disabled={Boolean(saving)}
                onClick={() => setShowForm(false)}
                className={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={Boolean(saving)}
                className={primaryButton}
              >
                {saving === "regulation" ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}

                Save Regulation
              </button>

            </div>

          </form>

        </section>
      )}

      {/* REGULATIONS TABLE */}

      <section className={`${cardClass} overflow-hidden`}>

        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">

          <h3 className="text-sm font-bold text-[#075e59]">
            Academic Regulations
          </h3>

          <span className="text-xs text-slate-500">
            {data.regulations.length} records
          </span>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[520px] text-left text-sm">

            <thead className="bg-[#f5f1e7]/60 text-xs text-[#075e59]">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Regulation Name</th>
                <th className="px-4 py-3">Effective From</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {loading ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center">
                    <Loader2
                      size={20}
                      className="mx-auto animate-spin text-[#075e59]"
                    />
                  </td>
                </tr>
              ) : data.regulations.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="p-6 text-center text-slate-500"
                  >
                    No regulations found.
                  </td>
                </tr>
              ) : (
                data.regulations.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50"
                  >

                    <td className="px-4 py-3 font-bold text-[#075e59]">
                      {item.regulation_code}
                    </td>

                    <td className="px-4 py-3 text-slate-700">
                      {item.regulation_name}
                    </td>

                    <td className="px-4 py-3 text-slate-500">
                      {item.effective_from
                        ? String(item.effective_from).slice(0, 10)
                        : "—"}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`rounded-md px-2 py-1 text-xs font-semibold ${
                          Number(item.is_active) === 1
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {Number(item.is_active) === 1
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

      </section>

      {/* ASSIGN REGULATION */}

      <section className={`${cardClass} p-4`}>

        <div className="mb-4 flex items-center gap-2">

          <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#075e59]/10 text-[#075e59]">
            <Link2 size={19} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#075e59]">
              Assign Regulation to Program
            </h3>

            <p className="mt-0.5 text-xs text-slate-500">
              Select the program, session and applicable regulation.
            </p>
          </div>

        </div>

        <form onSubmit={saveMapping}>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">

            {/* DEGREE PROGRAM */}

            <div>
              <label className={labelClass}>
                Degree Program *
              </label>

              <select
                name="program_id"
                value={mapping.program_id}
                onChange={handleMappingChange}
                disabled={loading || Boolean(saving)}
                required
                className={inputClass}
              >
                <option value="">Select program</option>

                {data.programs.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.program_name}
                  </option>
                ))}
              </select>
            </div>

            {/* ACADEMIC SESSION */}

            <div>
              <label className={labelClass}>
                Academic Session *
              </label>

              <select
                name="academic_session_id"
                value={mapping.academic_session_id}
                onChange={handleMappingChange}
                disabled={loading || Boolean(saving)}
                required
                className={inputClass}
              >
                <option value="">Select session</option>

                {data.sessions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.session_name}
                  </option>
                ))}
              </select>
            </div>

            {/* ACADEMIC REGULATION */}

            <div>
              <label className={labelClass}>
                Academic Regulation *
              </label>

              <select
                name="regulation_id"
                value={mapping.regulation_id}
                onChange={handleMappingChange}
                disabled={loading || Boolean(saving)}
                required
                className={inputClass}
              >
                <option value="">Select regulation</option>

                {activeRegulations.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.regulation_code} - {item.regulation_name}
                  </option>
                ))}
              </select>
            </div>

          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

            <div className="text-xs">

              {alreadyMapped ? (
                <span className="font-medium text-amber-700">
                  This regulation is already assigned.
                </span>
              ) : (
                <span className="text-slate-500">
                  Saved mappings are available in examination configuration.
                </span>
              )}

            </div>

            <button
              type="submit"
              disabled={
                loading ||
                Boolean(saving) ||
                alreadyMapped ||
                !mapping.program_id ||
                !mapping.academic_session_id ||
                !mapping.regulation_id
              }
              className={primaryButton}
            >
              {saving === "mapping" ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}

              {saving === "mapping"
                ? "Saving..."
                : "Save Mapping"}
            </button>

          </div>

        </form>

      </section>

      {/* UNMAPPED PROGRAMS */}

      {!loading && unmappedPrograms.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">

          <div className="flex items-center gap-2">
            <AlertCircle size={17} className="text-amber-700" />

            <h3 className="text-sm font-semibold text-amber-800">
              Programs Without Active Regulation Mappings
            </h3>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">

            {unmappedPrograms.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={Boolean(saving)}
                onClick={() => {
                  setMapping({
                    ...initialMapping,
                    program_id: String(item.id),
                  });

                  setError("");
                  setSuccess("");
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
              >
                <Plus size={14} />
                {item.program_name}
              </button>
            ))}

          </div>

          <p className="mt-2 text-xs text-amber-700">
            Click a program to select it in the assignment form.
          </p>

        </section>
      )}

      {/* MAPPINGS TABLE */}

      <section className={`${cardClass} overflow-hidden`}>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">

          <div>
            <h3 className="text-sm font-bold text-[#075e59]">
              Assigned Regulations
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Active program-wise academic regulation mappings.
            </p>
          </div>

          <span className="text-xs font-medium text-slate-500">
            {data.programRegulations.length} mappings
          </span>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[650px] text-left text-sm">

            <thead className="bg-[#f5f1e7]/60 text-xs text-[#075e59]">

              <tr>
                <th className="px-4 py-3">S.No</th>
                <th className="px-4 py-3">Degree Program</th>
                <th className="px-4 py-3">Academic Session</th>
                <th className="px-4 py-3">Regulation</th>
                <th className="px-4 py-3">Status</th>
              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100">

              {loading ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center">
                    <Loader2
                      size={20}
                      className="mx-auto animate-spin text-[#075e59]"
                    />
                  </td>
                </tr>
              ) : data.programRegulations.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="p-6 text-center text-slate-500"
                  >
                    No active regulation mappings found.
                  </td>
                </tr>
              ) : (
                data.programRegulations.map((item, index) => (
                  <tr
                    key={`${item.program_id}-${item.regulation_id}-${item.academic_session_id}`}
                    className="hover:bg-slate-50"
                  >

                    <td className="px-4 py-3 text-slate-500">
                      {index + 1}
                    </td>

                    <td className="px-4 py-3 font-semibold text-[#075e59]">
                      {getProgramName(item.program_id)}
                    </td>

                    <td className="px-4 py-3 text-slate-600">
                      {getSessionName(item.academic_session_id)}
                    </td>

                    <td className="px-4 py-3 text-slate-700">
                      {getRegulationName(item.regulation_id)}
                    </td>

                    <td className="px-4 py-3">
                      <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                        Active
                      </span>
                    </td>

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

      </section>

    </div>
  );
}
