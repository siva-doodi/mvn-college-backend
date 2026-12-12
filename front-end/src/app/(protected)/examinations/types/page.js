
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ClipboardList,
  Plus,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "").replace(/\/api$/, "");

const card = "rounded-3xl bg-white shadow-sm ring-1 ring-[#075e59]/10";

const initialForm = {
  exam_name: "",
  exam_code: "",
  description: "",
  display_order: 1,
};

function getAdminToken() {
  if (typeof window === "undefined") return null;

  // Match this key to your existing admin authentication storage.
  return localStorage.getItem("admin_token");
}

export default function ExaminationTypesPage() {
  const [examTypes, setExamTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadExamTypes = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = getAdminToken();

      if (!token) {
        throw new Error(
          "Admin login token not found. Please log in again."
        );
      }

      const response = await fetch(
        `${API_BASE}/api/academics/admin/master-data`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load examination types."
        );
      }

      setExamTypes(result.data?.examTypes || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExamTypes();
  }, [loadExamTypes]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const examName = form.exam_name.trim();
    const examCode = form.exam_code.trim().toUpperCase();

    if (!examName || !examCode) {
      setError("Examination name and code are required.");
      return;
    }

    const order = Number(form.display_order);

    if (!Number.isInteger(order) || order < 0) {
      setError("Display order must be a non-negative integer.");
      return;
    }

    setSaving(true);

    try {
      const token = getAdminToken();

      if (!token) {
        throw new Error(
          "Admin login token not found. Please log in again."
        );
      }

      const response = await fetch(
        `${API_BASE}/api/academics/admin/exam-types`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            exam_name: examName,
            exam_code: examCode,
            description: form.description.trim(),
            display_order: order,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to create examination type."
        );
      }

      setSuccess(
        result.message || "Examination type created successfully."
      );

      setForm(initialForm);
      setShowForm(false);

      await loadExamTypes();
    } catch (err) {
      setError(err.message || "Unable to save examination type.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 selection:bg-[#075e59] selection:text-white">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-bold text-slate-500">
            Examination Management / Examination Types
          </p>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#075e59]">
            Examination Types
          </h1>

          <p className="mt-2 text-sm font-medium text-slate-500">
            Create and manage examination names dynamically.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={loadExamTypes}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-[#075e59]/20 bg-white px-4 py-3 text-sm font-bold text-[#075e59] hover:bg-[#f5f1e7] disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => {
              setShowForm((previous) => !previous);
              setError("");
              setSuccess("");
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#075e59] px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-[#054a46]"
          >
            {showForm ? <X size={18} /> : <Plus size={18} />}
            {showForm ? "Close" : "Add Examination"}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl bg-rose-50 p-4 text-sm font-semibold text-rose-700 ring-1 ring-rose-200"
        >
          <AlertCircle size={20} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200"
        >
          <CheckCircle2 size={20} />
          {success}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className={`${card} flex items-center gap-4 p-6`}>
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#075e59]/10 text-[#075e59]">
            <ClipboardList size={27} />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Examination Types
            </p>
            <p className="mt-1 text-3xl font-extrabold text-[#075e59]">
              {examTypes.length}
            </p>
          </div>
        </div>

        <div className={`${card} flex items-center gap-4 p-6`}>
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={27} />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Active Examination Types
            </p>
            <p className="mt-1 text-3xl font-extrabold text-[#075e59]">
              {examTypes.filter((item) => Number(item.is_active) === 1).length}
            </p>
          </div>
        </div>
      </div>

      {showForm && (
        <div className={`${card} p-6 sm:p-8`}>
          <h2 className="text-xl font-extrabold text-[#075e59]">
            Create Examination Type
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Define a new examination without modifying application code.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="exam_name"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Examination Name *
                </label>

                <input
                  id="exam_name"
                  name="exam_name"
                  value={form.exam_name}
                  onChange={handleChange}
                  required
                  placeholder="Enter examination name"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="exam_code"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Examination Code *
                </label>

                <input
                  id="exam_code"
                  name="exam_code"
                  value={form.exam_code}
                  onChange={handleChange}
                  required
                  placeholder="Enter unique code"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 uppercase outline-none focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="display_order"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Display Order
                </label>

                <input
                  id="display_order"
                  type="number"
                  min="0"
                  step="1"
                  name="display_order"
                  value={form.display_order}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="description"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Description
                </label>

                <input
                  id="description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Optional description"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#075e59] px-6 py-3 text-sm font-bold text-white hover:bg-[#054a46] disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Plus size={18} />
                )}
                {saving ? "Saving..." : "Save Examination"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className={`${card} overflow-hidden`}>
        <div className="border-b border-[#075e59]/10 bg-[#f5f1e7]/30 px-6 py-5">
          <h2 className="text-xl font-extrabold text-[#075e59]">
            Examination Types List
          </h2>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            Records retrieved directly from MySQL.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-[#f5f1e7]/60 text-xs font-extrabold uppercase tracking-wider text-[#075e59]">
              <tr>
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Examination</th>
                <th className="px-6 py-4">Code</th>
                <th className="px-6 py-4">Order</th>
                <th className="px-6 py-4">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#075e59]/5">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <Loader2
                      size={26}
                      className="mx-auto animate-spin text-[#075e59]"
                    />
                    <p className="mt-3 text-slate-500">
                      Loading examinations...
                    </p>
                  </td>
                </tr>
              ) : examTypes.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-slate-500"
                  >
                    No examination types created yet.
                  </td>
                </tr>
              ) : (
                examTypes.map((item) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-[#f5f1e7]/40"
                  >
                    <td className="px-6 py-4 font-bold text-slate-500">
                      {item.id}
                    </td>

                    <td className="px-6 py-4 font-bold text-[#075e59]">
                      {item.exam_name}
                    </td>

                    <td className="px-6 py-4 font-semibold text-slate-600">
                      {item.exam_code}
                    </td>

                    <td className="px-6 py-4 text-slate-600">
                      {item.display_order}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          Number(item.is_active) === 1
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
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
      </div>
    </div>
  );
}
