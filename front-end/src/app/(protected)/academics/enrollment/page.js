"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Users,
  GraduationCap,
  Search,
  RefreshCw,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
  BookOpen,
  UsersRound,
  Layers3,
  CalendarDays,
  CheckSquare,
  ShieldCheck,
} from "lucide-react";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const API = `${API_BASE}/api/academics`;

const inputClass =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10 disabled:bg-slate-50 disabled:opacity-60";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#075e59] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#054a46] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500";

function display(value) {
  return value === null ||
    value === undefined ||
    value === ""
    ? "—"
    : String(value);
}

function canPromote(student) {
  return Number(student.can_promote) === 1;
}

function StatusBadge({ value }) {
  const status = String(
    value || "UNKNOWN"
  ).toUpperCase();

  const color =
    ["ENROLLED", "PROMOTED", "COMPLETED"].includes(
      status
    )
      ? "bg-emerald-50 text-emerald-700"
      : status === "PENDING"
      ? "bg-amber-50 text-amber-700"
      : "bg-slate-100 text-slate-600";

  return (
    <span
      className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-semibold ${color}`}
    >
      {status}
    </span>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  description,
}) {
  return (
    <div className="rounded-2xl border border-[#075e59]/10 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#075e59]/10 text-[#075e59]">
          <Icon size={23} />
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            {label}
          </p>

          <p className="mt-1 text-3xl font-extrabold text-[#075e59]">
            {value}
          </p>
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-500">
        {description}
      </p>
    </div>
  );
}

function FilterField({ label, children }) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
        {label}
      </label>

      {children}
    </div>
  );
}

export default function EnrollmentPage() {
  const [master, setMaster] = useState({
    programs: [],
    semesters: [],
    sessions: [],
    sections: [],
  });

  const [students, setStudents] = useState([]);

  const [programId, setProgramId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [year, setYear] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [search, setSearch] = useState("");

  const [selectedIds, setSelectedIds] = useState([]);

  const [confirmation, setConfirmation] =
    useState(null);

  const [approved, setApproved] = useState(false);

  const [loadingMaster, setLoadingMaster] =
    useState(true);

  const [loadingStudents, setLoadingStudents] =
    useState(false);

  const [promoting, setPromoting] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const requestIdRef = useRef(0);

  // ========================================
  // AUTHENTICATED API REQUEST
  // ========================================

  const request = useCallback(
    async (path, options = {}) => {
      const token =
        localStorage.getItem("admin_token");

      if (!token) {
        throw new Error(
          "Admin login token is missing. Please log in again."
        );
      }

      const response = await fetch(
        `${API}${path}`,
        {
          ...options,

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...options.headers,
          },

          cache: "no-store",
        }
      );

      const payload = await response
        .json()
        .catch(() => ({}));

      if (!response.ok || !payload.success) {
        throw new Error(
          payload.message || "Request failed."
        );
      }

      return payload.data;
    },
    []
  );

  // ========================================
  // LOAD MASTER DATA
  // ========================================

  const loadMaster = useCallback(async () => {
    setLoadingMaster(true);

    try {
      const data = await request(
        "/admin/master-data"
      );

      setMaster({
        programs: data.programs || [],
        semesters: data.semesters || [],
        sessions:
          data.sessions ||
          data.academicSessions ||
          [],
        sections: data.sections || [],
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMaster(false);
    }
  }, [request]);

  // ========================================
  // LOAD STUDENTS
  // ========================================

  const loadStudents = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    setSelectedIds([]);
    setStudents([]);

    if (!programId) {
      setLoadingStudents(false);
      return;
    }

    setLoadingStudents(true);

    try {
      const params = new URLSearchParams({
        program_id: programId,
      });

      if (sessionId) {
        params.set(
          "academic_session_id",
          sessionId
        );
      }

      if (year) {
        params.set("year", year);
      }

      if (semesterId) {
        params.set("semester_id", semesterId);
      }

      if (sectionId) {
        params.set("section_id", sectionId);
      }

      const data = await request(
        `/admin/enrollment/students?${params.toString()}`
      );

      if (requestId !== requestIdRef.current) {
        return;
      }

      setStudents(
        Array.isArray(data) ? data : []
      );
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setStudents([]);
        setError(err.message);
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoadingStudents(false);
      }
    }
  }, [
    programId,
    sessionId,
    year,
    semesterId,
    sectionId,
    request,
  ]);

  useEffect(() => {
    loadMaster();
  }, [loadMaster]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  // ========================================
  // DYNAMIC FILTER OPTIONS
  // ========================================

  const programSemesters = useMemo(() => {
    return master.semesters
      .filter(
        (item) =>
          String(item.program_id) ===
            String(programId) &&
          Number(item.is_active) === 1
      )
      .sort(
        (a, b) =>
          Number(a.semester_number) -
          Number(b.semester_number)
      );
  }, [master.semesters, programId]);

  const availableYears = useMemo(() => {
    return [
      ...new Set(
        programSemesters
          .map((item) => Number(item.year_number))
          .filter((item) => item > 0)
      ),
    ].sort((a, b) => a - b);
  }, [programSemesters]);

  const filteredSemesters = useMemo(() => {
    return programSemesters.filter(
      (item) =>
        !year ||
        Number(item.year_number) === Number(year)
    );
  }, [programSemesters, year]);

  const filteredSections = useMemo(() => {
    return master.sections.filter(
      (item) =>
        String(item.program_id) ===
        String(programId)
    );
  }, [master.sections, programId]);

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return students;

    return students.filter((student) => {
      return [
        student.first_name,
        student.last_name,
        student.roll_number,
        student.registration_number,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [students, search]);

  const eligibleStudents = useMemo(() => {
    return filteredStudents.filter(canPromote);
  }, [filteredStudents]);

  const selectedStudents = useMemo(() => {
    return eligibleStudents.filter((student) =>
      selectedIds.includes(
        Number(student.student_id)
      )
    );
  }, [eligibleStudents, selectedIds]);

  const allSelected =
    eligibleStudents.length > 0 &&
    eligibleStudents.every((student) =>
      selectedIds.includes(
        Number(student.student_id)
      )
    );

  const busy =
    loadingMaster ||
    loadingStudents ||
    promoting;

  // ========================================
  // SELECTION
  // ========================================

  function toggleStudent(student) {
    if (!canPromote(student) || busy) return;

    const id = Number(student.student_id);

    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  function toggleAll() {
    if (busy) return;

    setSelectedIds(
      allSelected
        ? []
        : eligibleStudents.map((student) =>
            Number(student.student_id)
          )
    );
  }

  function resetSelection() {
    setSelectedIds([]);
    setMessage("");
    setError("");
  }

  function openConfirmation(items) {
    if (
      busy ||
      !items.length ||
      items.some((item) => !canPromote(item))
    ) {
      return;
    }

    if (items.length > 500) {
      setError(
        "Select a maximum of 500 students per batch."
      );
      return;
    }

    setError("");
    setApproved(false);
    setConfirmation([...items]);
  }

  // ========================================
  // CONFIRM PROMOTION
  // ========================================

  async function confirmPromotion() {
    if (
      !confirmation?.length ||
      !approved ||
      promoting
    ) {
      return;
    }

    setPromoting(true);
    setError("");
    setMessage("");

    try {
      const items = confirmation.map(
        (student) => ({
          student_id: Number(student.student_id),
          history_id: Number(student.history_id),
          current_semester: Number(
            student.current_semester
          ),
        })
      );

      let result;

      if (items.length === 1) {
        result = await request(
          `/admin/enrollment/students/${items[0].student_id}/promote`,
          {
            method: "POST",
            body: JSON.stringify(items[0]),
          }
        );

        setMessage(
          `${result.student_name} successfully promoted to Year ${result.current_year}, Semester ${result.current_semester}.`
        );
      } else {
        result = await request(
          "/admin/enrollment/students/bulk-promote",
          {
            method: "POST",

            body: JSON.stringify({
              students: items,
            }),
          }
        );

        setMessage(
          `${result.promoted} students promoted successfully. Previous academic records have been preserved.`
        );
      }

      setConfirmation(null);
      setSelectedIds([]);
      setApproved(false);

      await loadStudents();
    } catch (err) {
      setError(err.message);
      setConfirmation(null);
      setApproved(false);

      // Refresh before allowing another attempt.
      await loadStudents();
    } finally {
      setPromoting(false);
    }
  }

  // ========================================
  // PROMOTION SUMMARY
  // ========================================

  const promotionGroups = useMemo(() => {
    const groups = {};

    for (const student of confirmation || []) {
      const key =
        `Year ${student.current_year}, Semester ${student.current_semester}` +
        ` → Year ${student.next_year_number}, Semester ${student.next_semester_number}`;

      groups[key] = (groups[key] || 0) + 1;
    }

    return Object.entries(groups);
  }, [confirmation]);

  // ========================================
  // PAGE
  // ========================================

  return (
    <main className="min-w-0 space-y-5 pb-10 selection:bg-[#075e59] selection:text-white">

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#075e59] text-white">
            <GraduationCap size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#075e59] sm:text-3xl">
              Enrollment & Promotion
            </h1>

            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Manage individual and bulk student promotion.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setError("");
            setMessage("");
            loadMaster();
            loadStudents();
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-[#075e59]/15 bg-white px-4 py-2.5 text-sm font-semibold text-[#075e59] hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={busy ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* MESSAGES */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle
            size={18}
            className="shrink-0"
          />

          <span>{error}</span>
        </div>
      )}

      {message && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2
            size={18}
            className="shrink-0"
          />

          <span>{message}</span>
        </div>
      )}

      {/* FILTERS */}

      <section className="rounded-2xl border border-[#075e59]/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <Layers3
            size={19}
            className="text-[#075e59]"
          />

          <h2 className="font-bold text-[#075e59]">
            Academic Filters
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

          <FilterField label="Degree Program">
            <select
              value={programId}
              disabled={busy}
              className={inputClass}
              onChange={(event) => {
                resetSelection();

                setProgramId(event.target.value);
                setSessionId("");
                setYear("");
                setSemesterId("");
                setSectionId("");
                setSearch("");
              }}
            >
              <option value="">
                Select Degree Program
              </option>

              {master.programs
                .filter(
                  (item) =>
                    Number(item.is_active) === 1
                )
                .map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.program_name}
                  </option>
                ))}
            </select>
          </FilterField>

          <FilterField label="Academic Session">
            <select
              value={sessionId}
              disabled={!programId || busy}
              className={inputClass}
              onChange={(event) => {
                resetSelection();
                setSessionId(event.target.value);
              }}
            >
              <option value="">
                All Academic Sessions
              </option>

              {master.sessions.map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                >
                  {item.session_name}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label="Student Year">
            <select
              value={year}
              disabled={!programId || busy}
              className={inputClass}
              onChange={(event) => {
                resetSelection();

                setYear(event.target.value);
                setSemesterId("");
              }}
            >
              <option value="">All Years</option>

              {availableYears.map((item) => (
                <option key={item} value={item}>
                  Year {item}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label="Current Semester">
            <select
              value={semesterId}
              disabled={!programId || busy}
              className={inputClass}
              onChange={(event) => {
                resetSelection();

                setSemesterId(event.target.value);
              }}
            >
              <option value="">
                All Semesters
              </option>

              {filteredSemesters.map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                >
                  {item.semester_name}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label="Student Section">
            <select
              value={sectionId}
              disabled={!programId || busy}
              className={inputClass}
              onChange={(event) => {
                resetSelection();

                setSectionId(event.target.value);
              }}
            >
              <option value="">All Sections</option>

              {filteredSections.map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                >
                  Section {item.section_name}
                  {Number(item.is_active) === 0
                    ? " (Inactive)"
                    : ""}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label="Search Student">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-3.5 text-slate-400"
              />

              <input
                type="text"
                value={search}
                disabled={!programId || busy}
                placeholder="Name, roll or registration number"
                className={`${inputClass} pl-9`}
                onChange={(event) => {
                  resetSelection();
                  setSearch(event.target.value);
                }}
              />
            </div>
          </FilterField>
        </div>
      </section>

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={Users}
          label="Total Students"
          value={filteredStudents.length}
          description="Students matching current filters"
        />

        <StatCard
          icon={CheckCircle2}
          label="Available for Promotion"
          value={eligibleStudents.length}
          description="Students with valid next enrollment"
        />

        <StatCard
          icon={CheckSquare}
          label="Selected Students"
          value={selectedStudents.length}
          description="Students selected for promotion"
        />
      </div>

      {/* BULK PROMOTION TOOLBAR */}

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#075e59]/15 bg-[#f5f1e7]/60 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#075e59] text-white">
            <UsersRound size={22} />
          </div>

          <div>
            <h2 className="font-extrabold text-[#075e59]">
              Bulk Student Promotion
            </h2>

            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Select students and move them to their next semester.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={
            busy || !selectedStudents.length
          }
          onClick={() =>
            openConfirmation(selectedStudents)
          }
          className={primaryButton}
        >
          Promote Selected ({selectedStudents.length})
          <ArrowRight size={16} />
        </button>
      </section>

      {/* STUDENT TABLE */}

      <section className="overflow-hidden rounded-2xl border border-[#075e59]/10 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:px-5">
          <div className="flex items-center gap-2">
            <Users
              size={19}
              className="text-[#075e59]"
            />

            <h2 className="font-bold text-[#075e59]">
              Student Enrollment
            </h2>

            <span className="rounded-full bg-[#075e59]/10 px-2.5 py-1 text-xs font-bold text-[#075e59]">
              {filteredStudents.length}
            </span>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={allSelected}
              disabled={
                busy || !eligibleStudents.length
              }
              onChange={toggleAll}
              className="h-4 w-4 accent-[#075e59]"
            />

            Select All Available
          </label>
        </div>

        {!programId ? (
          <div className="px-5 py-16 text-center">
            <BookOpen
              size={38}
              className="mx-auto text-slate-300"
            />

            <p className="mt-3 text-sm font-semibold text-slate-600">
              Select a degree program
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Choose academic filters to view students.
            </p>
          </div>
        ) : loadingStudents ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#075e59]">
            <Loader2
              size={22}
              className="animate-spin"
            />
            Loading students...
          </div>
        ) : !filteredStudents.length ? (
          <div className="px-5 py-16 text-center text-sm text-slate-500">
            No students found for the selected filters.
          </div>
        ) : (
          <>

            {/* DESKTOP VIEW */}

            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full whitespace-nowrap text-left text-sm">

                <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label="Select all available students"
                        checked={allSelected}
                        onChange={toggleAll}
                        disabled={
                          busy ||
                          !eligibleStudents.length
                        }
                        className="h-4 w-4 accent-[#075e59]"
                      />
                    </th>

                    <th className="px-4 py-3">
                      Student
                    </th>

                    <th className="px-4 py-3">
                      Roll Number
                    </th>

                    <th className="px-4 py-3">
                      Current Academic Level
                    </th>

                    <th className="px-4 py-3">
                      Section
                    </th>

                    <th className="px-4 py-3">
                      Enrollment
                    </th>

                    <th className="px-4 py-3">
                      Promote To
                    </th>

                    <th className="px-4 py-3 text-right">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student) => {
                    const checked =
                      selectedIds.includes(
                        Number(student.student_id)
                      );

                    return (
                      <tr
                        key={student.student_id}
                        className={
                          checked
                            ? "bg-[#075e59]/[0.035]"
                            : "hover:bg-slate-50/60"
                        }
                      >
                        <td className="px-4 py-4">
                          <input
                            type="checkbox"
                            aria-label={`Select ${student.first_name} ${student.last_name}`}
                            checked={checked}
                            disabled={
                              busy ||
                              !canPromote(student)
                            }
                            onChange={() =>
                              toggleStudent(student)
                            }
                            className="h-4 w-4 accent-[#075e59] disabled:opacity-40"
                          />
                        </td>

                        <td className="px-4 py-4">
                          <p className="font-bold text-slate-800">
                            {student.first_name}{" "}
                            {student.last_name}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {student.registration_number}
                          </p>

                          <p className="mt-1 text-[11px] text-slate-400">
                            {display(student.session_name)}
                          </p>
                        </td>

                        <td className="px-4 py-4 text-slate-700">
                          {student.roll_number}
                        </td>

                        <td className="px-4 py-4">
                          <p className="font-semibold text-slate-700">
                            Year {student.current_year}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            Semester {student.current_semester}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          {display(student.section_name)}
                        </td>

                        <td className="px-4 py-4">
                          <StatusBadge
                            value={student.enrollment_status}
                          />

                          <p className="mt-1 text-[11px] text-slate-500">
                            {display(student.promotion_status)}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          {student.next_semester_id ? (
                            <>
                              <p className="font-bold text-[#075e59]">
                                Year {student.next_year_number}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                Semester {student.next_semester_number}
                              </p>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400">
                              No next semester
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4 text-right">
                          <button
                            type="button"
                            disabled={
                              busy ||
                              !canPromote(student)
                            }
                            onClick={() =>
                              openConfirmation([student])
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#075e59] px-3 py-2 text-xs font-semibold text-white hover:bg-[#054a46] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                          >
                            Promote
                            <ArrowRight size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* MOBILE AND TABLET VIEW */}

            <div className="divide-y divide-slate-100 xl:hidden">
              {filteredStudents.map((student) => {
                const checked =
                  selectedIds.includes(
                    Number(student.student_id)
                  );

                return (
                  <div
                    key={student.student_id}
                    className={`space-y-4 p-4 ${
                      checked
                        ? "bg-[#075e59]/[0.035]"
                        : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${student.first_name} ${student.last_name}`}
                        checked={checked}
                        disabled={
                          busy ||
                          !canPromote(student)
                        }
                        onChange={() =>
                          toggleStudent(student)
                        }
                        className="mt-1 h-4 w-4 accent-[#075e59]"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-800">
                          {student.first_name}{" "}
                          {student.last_name}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {student.roll_number}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {student.registration_number}
                        </p>
                      </div>

                      <StatusBadge
                        value={student.enrollment_status}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                      <div>
                        <p className="text-slate-500">
                          Current Level
                        </p>

                        <p className="mt-1 font-bold">
                          Year {student.current_year},
                          Semester {student.current_semester}
                        </p>
                      </div>

                      <div>
                        <p className="text-slate-500">
                          Promote To
                        </p>

                        <p className="mt-1 font-bold text-[#075e59]">
                          {student.next_semester_id
                            ? `Year ${student.next_year_number}, Semester ${student.next_semester_number}`
                            : "No next semester"}
                        </p>
                      </div>

                      <div>
                        <p className="text-slate-500">
                          Academic Session
                        </p>

                        <p className="mt-1 font-semibold">
                          {display(student.session_name)}
                        </p>
                      </div>

                      <div>
                        <p className="text-slate-500">
                          Section
                        </p>

                        <p className="mt-1 font-semibold">
                          {display(student.section_name)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={
                        busy ||
                        !canPromote(student)
                      }
                      onClick={() =>
                        openConfirmation([student])
                      }
                      className={`${primaryButton} w-full`}
                    >
                      Promote Student
                      <ArrowRight size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* INFORMATION */}

      <div className="flex items-start gap-3 rounded-xl border border-[#075e59]/10 bg-white p-4">
        <ShieldCheck
          size={22}
          className="shrink-0 text-[#075e59]"
        />

        <div>
          <p className="text-sm font-bold text-[#075e59]">
            Academic Record Protection
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-500">
            Promotion preserves student details,
            login credentials and previous academic
            records. Only the current academic
            position and enrollment history are updated.
            Examination eligibility must be verified
            by the administrator before promotion.
          </p>
        </div>
      </div>

      {/* CONFIRMATION MODAL */}

      {confirmation && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="promotion-title"
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >

            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#075e59]/10 text-[#075e59]">
                  <GraduationCap size={22} />
                </div>

                <div>
                  <h3
                    id="promotion-title"
                    className="text-lg font-bold text-[#075e59]"
                  >
                    Confirm Promotion
                  </h3>

                  <p className="text-xs text-slate-500">
                    {confirmation.length} student(s) selected
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close confirmation"
                disabled={promoting}
                onClick={() => setConfirmation(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-5">

              {confirmation.length === 1 && (
                <p className="text-sm text-slate-600">
                  Promote{" "}
                  <strong className="text-slate-800">
                    {confirmation[0].first_name}{" "}
                    {confirmation[0].last_name}
                  </strong>
                  ?
                </p>
              )}

              <div className="space-y-2">
                {promotionGroups.map(
                  ([label, count]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-3 rounded-xl bg-[#075e59]/5 p-3"
                    >
                      <div className="flex items-center gap-2">
                        <CalendarDays
                          size={18}
                          className="shrink-0 text-[#075e59]"
                        />

                        <p className="text-xs font-bold leading-5 text-[#075e59]">
                          {label}
                        </p>
                      </div>

                      <span className="shrink-0 rounded-md bg-white px-2 py-1 text-xs font-bold text-[#075e59]">
                        {count}
                      </span>
                    </div>
                  )
                )}
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                Examination results and backlog
                eligibility are not automatically verified.
                Confirm that the selected students are
                approved for promotion according to
                college regulations.
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3">
                <input
                  type="checkbox"
                  checked={approved}
                  disabled={promoting}
                  onChange={(event) =>
                    setApproved(event.target.checked)
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#075e59]"
                />

                <span className="text-xs font-medium leading-5 text-slate-700">
                  I have verified the academic eligibility
                  of the selected students and approve
                  their promotion.
                </span>
              </label>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 p-4">
              <button
                type="button"
                disabled={promoting}
                onClick={() => setConfirmation(null)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={!approved || promoting}
                onClick={confirmPromotion}
                className={primaryButton}
              >
                {promoting ? (
                  <>
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                    Promoting...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    Confirm Promotion
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}
    </main>
  );
}