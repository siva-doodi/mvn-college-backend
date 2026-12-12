
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  RefreshCw,
  Loader2,
  Send,
  X,
  Eye,
  Users,
  BookOpen,
  GraduationCap,
  SlidersHorizontal,
  Search,
  LockKeyhole,
  ShieldCheck,
  ArrowRight,
  Clock3,
  CheckCheck,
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

const API = `${API_BASE}/api/academics/admin`;

const card =
  "rounded-2xl border border-[#075e59]/10 bg-white shadow-sm";

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#075e59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#054a46] disabled:cursor-not-allowed disabled:opacity-40";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[#075e59]/15 bg-white px-4 py-2.5 text-sm font-bold text-[#075e59] transition hover:bg-[#f5f1e7]/50 disabled:cursor-not-allowed disabled:opacity-40";

const EMPTY_FILTERS = {
  academic_session_id: "",
  program_id: "",
  regulation_id: "",
  year_number: "",
  semester_id: "",
  exam_type_id: "",
};

const EMPTY_MASTER = {
  programs: [],
  sessions: [],
  regulations: [],
  programRegulations: [],
  semesters: [],
  subjects: [],
  examTypes: [],
  assessments: [],
  enrollments: [],
};

const SCOPE_FIELDS = [
  "academic_session_id",
  "program_id",
  "regulation_id",
  "semester_id",
  "exam_type_id",
];

// ==========================================
// API HELPER
// ==========================================

function getToken() {
  if (typeof window === "undefined") return "";

  return localStorage.getItem("admin_token") || "";
}

async function apiRequest(path, options = {}) {
  const token = getToken();

  if (!token) {
    throw new Error(
      "Admin token not found. Please log in again."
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
// GENERAL HELPERS
// ==========================================

const sameId = (a, b) => String(a) === String(b);

function yearLabel(year) {
  const labels = {
    1: "First Year",
    2: "Second Year",
    3: "Third Year",
    4: "Fourth Year",
    5: "Fifth Year",
    6: "Sixth Year",
  };

  return labels[Number(year)] || `Year ${year}`;
}

function formatMarks(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "—";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return Number.isInteger(number)
    ? String(number)
    : number.toFixed(2);
}

function studentName(student) {
  return (
    [student.first_name, student.last_name]
      .filter(Boolean)
      .join(" ") || "Student"
  );
}

function isCompleted(student, assessment) {
  if (!student || !student.mark_id) return false;

  const status = String(
    student.result_status || ""
  ).toUpperCase();

  if (status === "ABSENT") {
    return student.marks_obtained === null;
  }

  if (
    student.marks_obtained === null ||
    student.marks_obtained === undefined ||
    student.marks_obtained === ""
  ) {
    return false;
  }

  const marks = Number(student.marks_obtained);

  return (
    Number.isFinite(marks) &&
    marks >= 0 &&
    marks <= Number(assessment.maximum_marks) &&
    ["PASS", "FAIL", "RECORDED"].includes(status)
  );
}

function uniqueStudents(students = []) {
  return Array.from(
    new Map(
      students.map((student) => [
        String(student.student_id),
        student,
      ])
    ).values()
  );
}

// ==========================================
// REUSABLE COMPONENTS
// ==========================================

function FilterField({
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled,
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-bold text-slate-600">
        {label}
      </span>

      <select
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        disabled={disabled}
        className={inputClass}
      >
        <option value="">{placeholder}</option>

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function StatusBadge({ status }) {
  const normalized = String(
    status || "PENDING"
  ).toUpperCase();

  const styles = {
    PUBLISHED: "bg-emerald-50 text-emerald-700",
    READY: "bg-emerald-50 text-emerald-700",
    PASS: "bg-emerald-50 text-emerald-700",
    DRAFT: "bg-blue-50 text-blue-700",
    RECORDED: "bg-blue-50 text-blue-700",
    FAIL: "bg-rose-50 text-rose-700",
    ABSENT: "bg-orange-50 text-orange-700",
    PENDING: "bg-amber-50 text-amber-700",
    INCOMPLETE: "bg-amber-50 text-amber-700",
    ERROR: "bg-rose-50 text-rose-700",
    "NO STUDENTS": "bg-slate-100 text-slate-600",
    LOADING: "bg-slate-100 text-slate-500",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-md px-2.5 py-1 text-[10px] font-extrabold tracking-wide ${
        styles[normalized] ||
        "bg-slate-100 text-slate-600"
      }`}
    >
      {normalized}
    </span>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  color = "text-[#075e59]",
}) {
  return (
    <div className="flex items-center justify-between gap-3 p-4 sm:p-5">
      <div>
        <p className="text-xs font-medium text-slate-500">
          {label}
        </p>

        <p
          className={`mt-1 text-2xl font-extrabold ${color}`}
        >
          {value}
        </p>
      </div>

      <Icon size={22} className={color} />
    </div>
  );
}

function EmptyState({
  icon: Icon = ClipboardList,
  title,
  description,
}) {
  return (
    <div className="px-5 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5f1e7]">
        <Icon
          size={27}
          className="text-[#075e59]/60"
        />
      </div>

      <h3 className="mt-4 text-sm font-extrabold text-slate-700">
        {title}
      </h3>

      <p className="mx-auto mt-1 max-w-md text-xs leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function ResultPublicationPage() {
  const [master, setMaster] = useState(EMPTY_MASTER);

  const [filters, setFilters] =
    useState(EMPTY_FILTERS);

  const [details, setDetails] = useState({});

  const [selectedIds, setSelectedIds] =
    useState([]);

  const [reviewId, setReviewId] = useState("");

  const [statusFilter, setStatusFilter] =
    useState("ALL");

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);

  const [loadingDetails, setLoadingDetails] =
    useState(false);

  const [publishing, setPublishing] =
    useState(false);

  const [confirmIds, setConfirmIds] =
    useState([]);

  const [reloadKey, setReloadKey] = useState(0);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ========================================
  // LOAD ACADEMIC MASTER DATA
  // ========================================

  const loadMaster = useCallback(
    async (initialize = false) => {
      setLoading(true);

      try {
        const result = await apiRequest(
          "/bulk-marks/excel/master-data"
        );

        const data = {
          ...EMPTY_MASTER,
          ...result.data,
        };

        setMaster(data);

        if (initialize) {
          const currentSession =
            data.sessions.find(
              (session) =>
                Number(session.is_current) === 1
            ) ||
            (data.sessions.length === 1
              ? data.sessions[0]
              : null);

          if (currentSession) {
            setFilters((previous) => ({
              ...previous,

              academic_session_id: String(
                currentSession.id
              ),
            }));
          }
        }

        return true;
      } catch (err) {
        setError(err.message);
        return false;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadMaster(true);
  }, [loadMaster]);

  // ========================================
  // DYNAMIC ACADEMIC FILTERS
  // ========================================

  const availablePrograms = useMemo(() => {
    if (!filters.academic_session_id) return [];

    return master.programs.filter((program) =>
      master.programRegulations.some(
        (mapping) =>
          sameId(mapping.program_id, program.id) &&
          sameId(
            mapping.academic_session_id,
            filters.academic_session_id
          )
      )
    );
  }, [master, filters.academic_session_id]);

  const availableRegulations = useMemo(() => {
    if (
      !filters.program_id ||
      !filters.academic_session_id
    ) {
      return [];
    }

    return master.regulations.filter((regulation) =>
      master.programRegulations.some(
        (mapping) =>
          sameId(
            mapping.program_id,
            filters.program_id
          ) &&
          sameId(
            mapping.academic_session_id,
            filters.academic_session_id
          ) &&
          sameId(
            mapping.regulation_id,
            regulation.id
          )
      )
    );
  }, [
    master,
    filters.program_id,
    filters.academic_session_id,
  ]);

  const availableYears = useMemo(() => {
    if (!filters.program_id) return [];

    return Array.from(
      new Set(
        master.semesters
          .filter((semester) =>
            sameId(
              semester.program_id,
              filters.program_id
            )
          )
          .map((semester) =>
            Number(semester.year_number)
          )
      )
    ).sort((a, b) => a - b);
  }, [master.semesters, filters.program_id]);

  const availableSemesters = useMemo(() => {
    if (
      !filters.program_id ||
      !filters.year_number
    ) {
      return [];
    }

    return master.semesters
      .filter(
        (semester) =>
          sameId(
            semester.program_id,
            filters.program_id
          ) &&
          sameId(
            semester.year_number,
            filters.year_number
          )
      )
      .sort(
        (a, b) =>
          Number(a.semester_number) -
          Number(b.semester_number)
      );
  }, [
    master.semesters,
    filters.program_id,
    filters.year_number,
  ]);

  const academicReady =
    Object.values(filters).every(Boolean) &&
    availablePrograms.some((item) =>
      sameId(item.id, filters.program_id)
    ) &&
    availableRegulations.some((item) =>
      sameId(item.id, filters.regulation_id)
    ) &&
    availableSemesters.some((item) =>
      sameId(item.id, filters.semester_id)
    ) &&
    master.examTypes.some((item) =>
      sameId(item.id, filters.exam_type_id)
    );

  // ========================================
  // HANDLE FILTER CHANGES
  // ========================================

  const changeFilter = (field, value) => {
    setError("");
    setSuccess("");
    setSelectedIds([]);
    setReviewId("");
    setConfirmIds([]);
    setDetails({});
    setSearch("");
    setStatusFilter("ALL");

    setFilters((previous) => {
      const next = {
        ...previous,
        [field]: value,
      };

      if (field === "academic_session_id") {
        next.program_id = "";
        next.regulation_id = "";
        next.year_number = "";
        next.semester_id = "";
        next.exam_type_id = "";
      }

      if (field === "program_id") {
        next.regulation_id = "";
        next.year_number = "";
        next.semester_id = "";
        next.exam_type_id = "";

        const regulationIds = new Set(
          master.programRegulations
            .filter(
              (mapping) =>
                sameId(mapping.program_id, value) &&
                sameId(
                  mapping.academic_session_id,
                  next.academic_session_id
                )
            )
            .map((mapping) =>
              String(mapping.regulation_id)
            )
        );

        const matchingRegulations =
          master.regulations.filter((regulation) =>
            regulationIds.has(
              String(regulation.id)
            )
          );

        if (matchingRegulations.length === 1) {
          next.regulation_id = String(
            matchingRegulations[0].id
          );
        }
      }

      if (field === "regulation_id") {
        next.year_number = "";
        next.semester_id = "";
        next.exam_type_id = "";
      }

      if (field === "year_number") {
        next.semester_id = "";
        next.exam_type_id = "";
      }

      if (field === "semester_id") {
        next.exam_type_id = "";
      }

      return next;
    });
  };

  // ========================================
  // FILTER ASSESSMENTS
  // ========================================

  const assessments = useMemo(() => {
    if (!academicReady) return [];

    return master.assessments
      .filter((assessment) =>
        SCOPE_FIELDS.every((field) =>
          sameId(
            assessment[field],
            filters[field]
          )
        )
      )
      .sort((a, b) =>
        String(a.subject_name || "").localeCompare(
          String(b.subject_name || "")
        )
      );
  }, [master.assessments, filters, academicReady]);

  const assessmentKey = assessments
    .map((item) => item.id)
    .join(",");

  // ========================================
  // LOAD STUDENT MARKS FOR ALL SUBJECTS
  // ========================================

  useEffect(() => {
    let cancelled = false;

    const ids = assessmentKey
      ? assessmentKey.split(",")
      : [];

    setDetails({});
    setSelectedIds([]);
    setReviewId("");

    if (!ids.length) {
      setLoadingDetails(false);
      return;
    }

    setLoadingDetails(true);

    async function loadDetails() {
      const nextDetails = {};

      // Limit concurrent requests.

      for (let index = 0; index < ids.length; index += 6) {
        const batch = ids.slice(index, index + 6);

        const results = await Promise.all(
          batch.map(async (id) => {
            try {
              const result = await apiRequest(
                `/assessments/${id}/students`
              );

              return [
                id,
                {
                  assessment:
                    result.data?.assessment,

                  students: uniqueStudents(
                    result.data?.students || []
                  ),

                  error: "",
                },
              ];
            } catch (err) {
              return [
                id,
                {
                  students: [],
                  error: err.message,
                },
              ];
            }
          })
        );

        if (cancelled) return;

        for (const [id, result] of results) {
          nextDetails[id] = result;
        }
      }

      if (!cancelled) {
        setDetails(nextDetails);
        setLoadingDetails(false);
      }
    }

    loadDetails();

    return () => {
      cancelled = true;
    };
  }, [assessmentKey, reloadKey]);

  // ========================================
  // ASSESSMENT PUBLICATION SUMMARY
  // ========================================

  const rows = useMemo(() => {
    return assessments.map((item) => {
      const detail = details[item.id];

      const assessment = {
        ...item,
        ...(detail?.assessment || {}),
      };

      const students = detail?.students || [];

      const completed = students.filter(
        (student) =>
          isCompleted(student, assessment)
      ).length;

      const total = students.length;
      const pending = total - completed;

      const published =
        assessment.publication_status ===
        "PUBLISHED";

      const ready =
        assessment.publication_status === "DRAFT" &&
        Boolean(detail) &&
        !detail.error &&
        total > 0 &&
        pending === 0;

      let readiness = "LOADING";

      if (detail?.error) {
        readiness = "ERROR";
      } else if (published) {
        readiness = "PUBLISHED";
      } else if (detail && total === 0) {
        readiness = "NO STUDENTS";
      } else if (ready) {
        readiness = "READY";
      } else if (detail) {
        readiness = "INCOMPLETE";
      }

      return {
        ...assessment,
        students,
        total,
        completed,
        pending,
        published,
        ready,
        readiness,
        loadError: detail?.error || "",
      };
    });
  }, [assessments, details]);

  const readyRows = rows.filter(
    (row) => row.ready
  );

  const publishedRows = rows.filter(
    (row) => row.published
  );

  const pendingMarks = rows.reduce(
    (total, row) =>
      total + (row.published ? 0 : row.pending),
    0
  );

  const visibleRows = rows.filter((row) => {
    if (statusFilter === "ALL") return true;

    if (statusFilter === "READY") {
      return row.ready;
    }

    if (statusFilter === "DRAFT") {
      return row.publication_status === "DRAFT";
    }

    if (statusFilter === "PUBLISHED") {
      return row.published;
    }

    return row.readiness === statusFilter;
  });

  const visibleReadyRows = visibleRows.filter(
    (row) => row.ready
  );

  const selectedRows = rows.filter(
    (row) =>
      row.ready &&
      selectedIds.includes(String(row.id))
  );

  const allVisibleSelected =
    visibleReadyRows.length > 0 &&
    visibleReadyRows.every((row) =>
      selectedIds.includes(String(row.id))
    );

  // ========================================
  // COMBINED STUDENT MARKS PREVIEW
  // ========================================

  const combinedStudents = useMemo(() => {
    const studentMap = new Map();

    rows.forEach((row) => {
      row.students.forEach((student) => {
        const id = String(student.student_id);

        if (!studentMap.has(id)) {
          studentMap.set(id, {
            ...student,
            subjectMarks: {},
          });
        }

        studentMap.get(id).subjectMarks[row.id] =
          student;
      });
    });

    return Array.from(studentMap.values()).sort(
      (a, b) =>
        String(a.roll_number || "").localeCompare(
          String(b.roll_number || ""),
          undefined,
          { numeric: true }
        )
    );
  }, [rows]);

  const previewSubjects = reviewId
    ? rows.filter((row) =>
        sameId(row.id, reviewId)
      )
    : rows;

  const filteredStudents = combinedStudents.filter(
    (student) => {
      const keyword = search.trim().toLowerCase();

      if (!keyword) return true;

      return [
        studentName(student),
        student.roll_number,
        student.registration_number,
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword);
    }
  );

  const configuredSubjectIds = new Set(
    assessments.map((item) =>
      String(item.subject_id)
    )
  );

  const missingSubjects = academicReady
    ? master.subjects.filter(
        (subject) =>
          sameId(
            subject.semester_id,
            filters.semester_id
          ) &&
          !configuredSubjectIds.has(
            String(subject.id)
          )
      )
    : [];

  const busy =
    loading || loadingDetails || publishing;

  // ========================================
  // SELECT SUBJECTS
  // ========================================

  function toggleSubject(row) {
    if (!row.ready || busy) return;

    const id = String(row.id);

    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  function toggleAllVisible() {
    const ids = visibleReadyRows.map((row) =>
      String(row.id)
    );

    setSelectedIds((previous) =>
      allVisibleSelected
        ? previous.filter(
            (id) => !ids.includes(id)
          )
        : [...new Set([...previous, ...ids])]
    );
  }

  // ========================================
  // REFRESH DATA
  // ========================================

  async function refresh() {
    setError("");
    setSuccess("");
    setSelectedIds([]);
    setConfirmIds([]);
    setDetails({});

    const loaded = await loadMaster();

    if (loaded) {
      setReloadKey((previous) => previous + 1);
    }
  }

  // ========================================
  // PUBLICATION
  // ========================================

  function openConfirmation(ids) {
    if (busy || !ids.length) return;

    const normalized = ids.map(String);

    const valid = normalized.every((id) =>
      readyRows.some((row) =>
        sameId(row.id, id)
      )
    );

    if (!valid) {
      setError(
        "Only draft assessments with completed marks can be published."
      );
      return;
    }

    if (normalized.length > 200) {
      setError(
        "Select a maximum of 200 assessments."
      );
      return;
    }

    setError("");
    setConfirmIds(normalized);
  }

  async function publishResults() {
    if (!confirmIds.length || publishing) return;

    setPublishing(true);
    setError("");
    setSuccess("");

    try {
      const result = await apiRequest(
        "/assessments/bulk/publish",
        {
          method: "PATCH",

          body: JSON.stringify({
            assessment_ids:
              confirmIds.map(Number),
          }),
        }
      );

      const publishedIds = [...confirmIds];

      setConfirmIds([]);
      setSelectedIds([]);

      // Immediately update confirmed publication status.

      setMaster((previous) => ({
        ...previous,

        assessments: previous.assessments.map(
          (assessment) =>
            publishedIds.includes(
              String(assessment.id)
            )
              ? {
                  ...assessment,
                  publication_status: "PUBLISHED",
                }
              : assessment
        ),
      }));

      setDetails((previous) => {
        const next = { ...previous };

        publishedIds.forEach((id) => {
          if (next[id]?.assessment) {
            next[id] = {
              ...next[id],

              assessment: {
                ...next[id].assessment,
                publication_status: "PUBLISHED",
              },
            };
          }
        });

        return next;
      });

      setSuccess(
        result.message ||
          "Results published successfully."
      );

      const loaded = await loadMaster();

      if (loaded) {
        setReloadKey(
          (previous) => previous + 1
        );
      }
    } catch (err) {
      setError(err.message);
      setConfirmIds([]);
      setSelectedIds([]);
      setReloadKey(
        (previous) => previous + 1
      );
    } finally {
      setPublishing(false);
    }
  }

  const confirmationRows = rows.filter((row) =>
    confirmIds.includes(String(row.id))
  );

  const selectedProgram = master.programs.find(
    (item) =>
      sameId(item.id, filters.program_id)
  );

  const selectedSemester = master.semesters.find(
    (item) =>
      sameId(item.id, filters.semester_id)
  );

  const selectedExam = master.examTypes.find(
    (item) =>
      sameId(item.id, filters.exam_type_id)
  );

  // ========================================
  // PAGE UI
  // ========================================

  return (
    <div className="space-y-4 pb-12">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-semibold text-slate-500">
            Examination Management / Result Publication
          </p>

          <h1 className="text-2xl font-extrabold text-[#075e59] sm:text-3xl">
            Result Publication
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Review and publish results year-wise,
            semester-wise and examination-wise.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={busy}
          className={secondaryButton}
        >
          <RefreshCw
            size={16}
            className={
              loading ? "animate-spin" : ""
            }
          />
          Refresh
        </button>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          <AlertCircle
            size={19}
            className="shrink-0"
          />

          <span className="flex-1 font-medium">
            {error}
          </span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700"
        >
          <CheckCircle2
            size={19}
            className="shrink-0"
          />

          <span className="flex-1">
            {success}
          </span>

          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss success"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* ACADEMIC CONFIGURATION */}

      <section className={`${card} p-4 sm:p-5`}>
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#075e59]/10 text-[#075e59]">
            <SlidersHorizontal size={20} />
          </div>

          <div>
            <h2 className="text-base font-extrabold text-[#075e59]">
              1. Academic Configuration
            </h2>

            <p className="mt-0.5 text-xs text-slate-500">
              Select the examination you want to publish.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

          <FilterField
            label="Academic Session"
            value={filters.academic_session_id}
            onChange={(value) =>
              changeFilter(
                "academic_session_id",
                value
              )
            }
            placeholder="Select academic session"
            disabled={loading || publishing}
            options={master.sessions.map(
              (session) => ({
                value: session.id,
                label: session.session_name,
              })
            )}
          />

          <FilterField
            label="Degree Program"
            value={filters.program_id}
            onChange={(value) =>
              changeFilter("program_id", value)
            }
            placeholder="Select degree program"
            disabled={
              loading ||
              publishing ||
              !filters.academic_session_id
            }
            options={availablePrograms.map(
              (program) => ({
                value: program.id,
                label: program.program_name,
              })
            )}
          />

          <FilterField
            label="Academic Regulation"
            value={filters.regulation_id}
            onChange={(value) =>
              changeFilter("regulation_id", value)
            }
            placeholder="Select regulation"
            disabled={
              loading ||
              publishing ||
              !filters.program_id
            }
            options={availableRegulations.map(
              (regulation) => ({
                value: regulation.id,
                label:
                  `${regulation.regulation_code} - ` +
                  regulation.regulation_name,
              })
            )}
          />

          <FilterField
            label="Student Year"
            value={filters.year_number}
            onChange={(value) =>
              changeFilter("year_number", value)
            }
            placeholder="Select student year"
            disabled={
              loading ||
              publishing ||
              !filters.regulation_id
            }
            options={availableYears.map((year) => ({
              value: year,
              label: yearLabel(year),
            }))}
          />

          <FilterField
            label="Semester"
            value={filters.semester_id}
            onChange={(value) =>
              changeFilter("semester_id", value)
            }
            placeholder="Select semester"
            disabled={
              loading ||
              publishing ||
              !filters.year_number
            }
            options={availableSemesters.map(
              (semester) => ({
                value: semester.id,
                label: semester.semester_name,
              })
            )}
          />

          <FilterField
            label="Examination Type"
            value={filters.exam_type_id}
            onChange={(value) =>
              changeFilter("exam_type_id", value)
            }
            placeholder="Select examination type"
            disabled={
              loading ||
              publishing ||
              !filters.semester_id
            }
            options={master.examTypes.map(
              (exam) => ({
                value: exam.id,
                label: exam.exam_name,
              })
            )}
          />
        </div>

        {filters.academic_session_id &&
          availablePrograms.length === 0 &&
          !loading && (
            <div className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
              No degree programs are mapped to
              this academic session.

              <Link
                href="/academics/regulations"
                className="ml-2 font-bold underline"
              >
                Open Academic Regulations
              </Link>
            </div>
          )}
      </section>

      {/* INITIAL LOADING */}

      {loading && !academicReady && (
        <section className={`${card} py-14`}>
          <Loader2
            size={28}
            className="mx-auto animate-spin text-[#075e59]"
          />

          <p className="mt-3 text-center text-sm text-slate-500">
            Loading academic configuration...
          </p>
        </section>
      )}

      {/* SELECT CONFIGURATION EMPTY STATE */}

      {!loading && !academicReady && (
        <section className={card}>
          <EmptyState
            icon={GraduationCap}
            title="Select Academic Configuration"
            description="Choose the academic session, degree program, regulation, year, semester and examination type to view publication details."
          />
        </section>
      )}

      {/* NO ASSESSMENTS */}

      {!loading &&
        academicReady &&
        assessments.length === 0 && (
          <section className={card}>
            <EmptyState
              icon={ClipboardCheck}
              title="No Assessments Configured"
              description="Configure examination assessments and enter student marks before publishing results."
            />

            <div className="flex justify-center pb-6">
              <Link
                href="/examinations/assessments"
                className={primaryButton}
              >
                Configure Assessments
                <ArrowRight size={16} />
              </Link>
            </div>
          </section>
        )}

      {/* MAIN EXAMINATION CONTENT */}

      {academicReady &&
        assessments.length > 0 && (
          <>

            {/* SUMMARY STATISTICS */}

            <section
              className={`${card} grid grid-cols-2 divide-x divide-y divide-slate-100 xl:grid-cols-5 xl:divide-y-0`}
            >
              <StatCard
                label="Eligible Students"
                value={
                  loadingDetails
                    ? "—"
                    : combinedStudents.length
                }
                icon={Users}
              />

              <StatCard
                label="Subjects & Labs"
                value={rows.length}
                icon={BookOpen}
              />

              <StatCard
                label="Ready to Publish"
                value={
                  loadingDetails
                    ? "—"
                    : readyRows.length
                }
                icon={CheckCircle2}
                color="text-emerald-600"
              />

              <StatCard
                label="Pending Marks"
                value={
                  loadingDetails
                    ? "—"
                    : pendingMarks
                }
                icon={Clock3}
                color="text-amber-600"
              />

              <StatCard
                label="Published"
                value={publishedRows.length}
                icon={ShieldCheck}
                color="text-blue-700"
              />
            </section>

            {/* UNCONFIGURED SUBJECT WARNING */}

            {missingSubjects.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle
                    size={19}
                    className="shrink-0 text-amber-600"
                  />

                  <div>
                    <p className="text-sm font-bold text-amber-800">
                      {missingSubjects.length} subject(s)
                      are not configured for this examination.
                    </p>

                    <p className="mt-1 text-xs text-amber-700">
                      {missingSubjects
                        .map(
                          (subject) =>
                            subject.subject_name
                        )
                        .join(", ")}
                    </p>
                  </div>
                </div>

                <Link
                  href="/examinations/assessments"
                  className="text-xs font-bold text-amber-800 underline"
                >
                  Configure Subjects
                </Link>
              </div>
            )}

            {/* SUBJECT PUBLICATION TABLE */}

            <section className={`${card} overflow-hidden`}>

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#075e59]/10 text-[#075e59]">
                    <ClipboardCheck size={21} />
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-[#075e59]">
                      2. Subject Publication
                    </h2>

                    <p className="mt-0.5 text-xs text-slate-500">
                      {selectedProgram?.program_name}
                      {" · "}
                      {selectedSemester?.semester_name}
                      {" · "}
                      {selectedExam?.exam_name}
                    </p>
                  </div>
                </div>

                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(
                      event.target.value
                    )
                  }
                  className={`${inputClass} sm:w-44`}
                >
                  <option value="ALL">
                    All Statuses
                  </option>

                  <option value="READY">
                    Ready to Publish
                  </option>

                  <option value="DRAFT">
                    Draft Assessments
                  </option>

                  <option value="INCOMPLETE">
                    Pending Marks
                  </option>

                  <option value="PUBLISHED">
                    Published
                  </option>

                  <option value="ERROR">
                    Loading Errors
                  </option>
                </select>
              </div>

              {/* SELECTION TOOLBAR */}

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-[#f5f1e7]/30 px-4 py-3 sm:px-5">
                <label className="flex items-center gap-2 text-xs font-bold text-[#075e59]">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleAllVisible}
                    disabled={
                      busy ||
                      visibleReadyRows.length === 0
                    }
                    className="h-4 w-4 rounded accent-[#075e59]"
                  />

                  Select All Ready Subjects
                </label>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">
                    {selectedRows.length} selected
                  </span>

                  {selectedIds.length > 0 && (
                    <button
                      type="button"
                      disabled={publishing}
                      onClick={() =>
                        setSelectedIds([])
                      }
                      className="text-xs font-bold text-[#075e59]"
                    >
                      Clear Selection
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left text-sm">
                  <thead className="bg-[#f5f1e7]/60 text-[11px] font-extrabold uppercase text-[#075e59]">
                    <tr>
                      <th className="w-12 px-4 py-3">
                        Select
                      </th>

                      <th className="px-4 py-3">
                        Subject / Lab
                      </th>

                      <th className="px-4 py-3">
                        Max / Pass
                      </th>

                      <th className="px-4 py-3">
                        Students
                      </th>

                      <th className="px-4 py-3">
                        Saved Marks
                      </th>

                      <th className="px-4 py-3">
                        Pending
                      </th>

                      <th className="px-4 py-3">
                        Status
                      </th>

                      <th className="px-4 py-3">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {loadingDetails ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="py-14 text-center"
                        >
                          <Loader2
                            size={25}
                            className="mx-auto animate-spin text-[#075e59]"
                          />

                          <p className="mt-3 text-xs text-slate-500">
                            Checking saved student marks...
                          </p>
                        </td>
                      </tr>
                    ) : visibleRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="py-12 text-center text-sm text-slate-500"
                        >
                          No matching assessments.
                        </td>
                      </tr>
                    ) : (
                      visibleRows.map((row) => {
                        const progress =
                          row.total > 0
                            ? Math.round(
                                (row.completed /
                                  row.total) *
                                  100
                              )
                            : 0;

                        return (
                          <tr
                            key={row.id}
                            className={`transition hover:bg-[#f5f1e7]/30 ${
                              selectedIds.includes(
                                String(row.id)
                              )
                                ? "bg-emerald-50/40"
                                : ""
                            }`}
                          >
                            <td className="px-4 py-4">
                              {row.published ? (
                                <LockKeyhole
                                  size={15}
                                  className="text-slate-400"
                                />
                              ) : (
                                <input
                                  type="checkbox"
                                  aria-label={`Select ${row.subject_name}`}
                                  checked={selectedIds.includes(
                                    String(row.id)
                                  )}
                                  disabled={
                                    !row.ready ||
                                    busy
                                  }
                                  onChange={() =>
                                    toggleSubject(row)
                                  }
                                  className="h-4 w-4 accent-[#075e59] disabled:opacity-40"
                                />
                              )}
                            </td>

                            <td className="px-4 py-4">
                              <p className="font-bold text-[#075e59]">
                                {row.subject_name}
                              </p>

                              <p className="mt-1 text-[11px] text-slate-500">
                                {row.subject_code}
                                {row.subject_type
                                  ? ` · ${row.subject_type}`
                                  : ""}
                              </p>

                              {row.loadError && (
                                <p className="mt-1 max-w-xs text-xs text-rose-600">
                                  {row.loadError}
                                </p>
                              )}
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-xs font-semibold text-slate-600">
                              {formatMarks(
                                row.maximum_marks
                              )}
                              {" / "}
                              {formatMarks(
                                row.minimum_pass_marks
                              )}
                            </td>

                            <td className="px-4 py-4 font-bold text-slate-700">
                              {row.loadError
                                ? "—"
                                : row.total}
                            </td>

                            <td className="px-4 py-4">
                              {row.loadError ? (
                                "—"
                              ) : (
                                <div className="min-w-20">
                                  <p className="text-xs font-bold text-[#075e59]">
                                    {row.completed}
                                    {" / "}
                                    {row.total}
                                  </p>

                                  <div className="mt-2 h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                                    <div
                                      className="h-full rounded-full bg-emerald-500 transition-all"
                                      style={{
                                        width:
                                          `${progress}%`,
                                      }}
                                    />
                                  </div>
                                </div>
                              )}
                            </td>

                            <td className="px-4 py-4">
                              <span
                                className={`text-xs font-bold ${
                                  row.pending > 0
                                    ? "text-amber-600"
                                    : "text-slate-500"
                                }`}
                              >
                                {row.loadError
                                  ? "—"
                                  : row.pending}
                              </span>
                            </td>

                            <td className="px-4 py-4">
                              <div className="flex flex-col items-start gap-1">
                                <StatusBadge
                                  status={
                                    row.readiness
                                  }
                                />

                                {!row.published && (
                                  <span className="text-[10px] text-slate-400">
                                    {row.publication_status}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-4 py-4">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={
                                    busy ||
                                    Boolean(
                                      row.loadError
                                    )
                                  }
                                  onClick={() => {
                                    setReviewId(
                                      String(row.id)
                                    );

                                    document
                                      .getElementById(
                                        "publication-preview"
                                      )
                                      ?.scrollIntoView({
                                        behavior:
                                          "smooth",
                                        block:
                                          "start",
                                      });
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#075e59]/15 px-3 py-2 text-xs font-bold text-[#075e59] hover:bg-[#f5f1e7] disabled:opacity-40"
                                >
                                  <Eye size={14} />
                                  Review
                                </button>

                                {!row.published && (
                                  <button
                                    type="button"
                                    disabled={
                                      !row.ready ||
                                      busy
                                    }
                                    onClick={() =>
                                      openConfirmation([
                                        row.id,
                                      ])
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#075e59] px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-35"
                                  >
                                    <Send size={14} />
                                    Publish
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* BULK PUBLICATION FOOTER */}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 bg-slate-50/60 p-4 sm:p-5">
                <div>
                  <p className="text-sm font-bold text-[#075e59]">
                    {selectedRows.length} assessment(s)
                    selected
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Only subjects with complete marks
                    can be published.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/examinations/marks"
                    className={secondaryButton}
                  >
                    <ClipboardList size={16} />
                    Manage Marks
                  </Link>

                  <button
                    type="button"
                    disabled={
                      busy ||
                      selectedRows.length === 0
                    }
                    onClick={() =>
                      openConfirmation(
                        selectedRows.map(
                          (row) => row.id
                        )
                      )
                    }
                    className={primaryButton}
                  >
                    <Send size={16} />
                    Publish Selected
                    {selectedRows.length > 0
                      ? ` (${selectedRows.length})`
                      : ""}
                  </button>
                </div>
              </div>
            </section>

            {/* STUDENT RESULTS PREVIEW */}

            <section
              id="publication-preview"
              className={`${card} scroll-mt-24 overflow-hidden`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#075e59]/10 text-[#075e59]">
                    <GraduationCap size={21} />
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-[#075e59]">
                      3. Student Results Preview
                    </h2>

                    <p className="mt-0.5 text-xs text-slate-500">
                      {filteredStudents.length} of{" "}
                      {combinedStudents.length} students
                      displayed
                    </p>
                  </div>
                </div>

                <select
                  value={reviewId}
                  onChange={(event) =>
                    setReviewId(event.target.value)
                  }
                  disabled={loadingDetails}
                  className={`${inputClass} sm:w-64`}
                >
                  <option value="">
                    All Subjects & Labs
                  </option>

                  {rows.map((row) => (
                    <option
                      key={row.id}
                      value={row.id}
                    >
                      {row.subject_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* SEARCH */}

              <div className="border-b border-slate-100 p-4">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-3 text-slate-400"
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Search student name, roll number or registration number..."
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>

              {loadingDetails ? (
                <div className="py-14 text-center">
                  <Loader2
                    size={25}
                    className="mx-auto animate-spin text-[#075e59]"
                  />
                </div>
              ) : filteredStudents.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No Students Found"
                  description="No matching eligible students are available for this examination."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[800px] text-left text-sm">
                    <thead className="bg-[#f5f1e7]/60 text-[#075e59]">
                      <tr>
                        <th className="px-4 py-4 text-xs">
                          S.No
                        </th>

                        <th className="min-w-[190px] px-4 py-4 text-xs">
                          Student Details
                        </th>

                        {previewSubjects.map(
                          (subject) => (
                            <th
                              key={subject.id}
                              className="min-w-[155px] border-l border-[#075e59]/5 px-4 py-4 text-center"
                            >
                              <p className="text-xs font-extrabold">
                                {subject.subject_code}
                              </p>

                              <p className="mt-1 text-[11px] font-medium">
                                {subject.subject_name}
                              </p>

                              <p className="mt-1 text-[10px] font-normal text-slate-500">
                                Max:{" "}
                                {formatMarks(
                                  subject.maximum_marks
                                )}
                                {" · Pass: "}
                                {formatMarks(
                                  subject.minimum_pass_marks
                                )}
                              </p>

                              <div className="mt-2">
                                <StatusBadge
                                  status={
                                    subject.publication_status
                                  }
                                />
                              </div>
                            </th>
                          )
                        )}

                        <th className="px-4 py-4 text-center text-xs">
                          Total
                        </th>

                        <th className="px-4 py-4 text-center text-xs">
                          Percentage
                        </th>

                        <th className="px-4 py-4 text-center text-xs">
                          Result
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {filteredStudents.map(
                        (student, index) => {
                          let obtained = 0;
                          let maximum = 0;
                          let pending = false;
                          let failed = false;
                          let absent = false;
                          let recorded = false;

                          previewSubjects.forEach(
                            (subject) => {
                              const mark =
                                student.subjectMarks[
                                  subject.id
                                ];

                              maximum += Number(
                                subject.maximum_marks ||
                                  0
                              );

                              if (
                                !isCompleted(
                                  mark,
                                  subject
                                )
                              ) {
                                pending = true;
                                return;
                              }

                              const status =
                                String(
                                  mark.result_status
                                ).toUpperCase();

                              if (
                                status === "ABSENT"
                              ) {
                                absent = true;
                              } else {
                                obtained += Number(
                                  mark.marks_obtained
                                );
                              }

                              if (
                                status === "FAIL"
                              ) {
                                failed = true;
                              }

                              if (
                                status === "RECORDED"
                              ) {
                                recorded = true;
                              }
                            }
                          );

                          const percentage =
                            maximum > 0
                              ? (
                                  (obtained /
                                    maximum) *
                                  100
                                ).toFixed(2)
                              : "0.00";

                          const result = pending
                            ? "PENDING"
                            : failed
                            ? "FAIL"
                            : absent
                            ? "ABSENT"
                            : recorded
                            ? "RECORDED"
                            : "PASS";

                          return (
                            <tr
                              key={
                                student.student_id
                              }
                              className="hover:bg-[#f5f1e7]/20"
                            >
                              <td className="px-4 py-4 text-xs text-slate-500">
                                {index + 1}
                              </td>

                              <td className="px-4 py-4">
                                <p className="text-sm font-bold text-slate-800">
                                  {studentName(
                                    student
                                  )}
                                </p>

                                <p className="mt-1 text-xs font-bold text-[#075e59]">
                                  {
                                    student.roll_number
                                  }
                                </p>

                                <p className="mt-1 text-[10px] text-slate-400">
                                  {
                                    student.registration_number
                                  }
                                </p>
                              </td>

                              {previewSubjects.map(
                                (subject) => {
                                  const mark =
                                    student
                                      .subjectMarks[
                                      subject.id
                                    ];

                                  const complete =
                                    isCompleted(
                                      mark,
                                      subject
                                    );

                                  const status =
                                    complete
                                      ? mark.result_status
                                      : "PENDING";

                                  return (
                                    <td
                                      key={
                                        subject.id
                                      }
                                      className="border-l border-slate-50 px-4 py-4 text-center"
                                    >
                                      <p className="text-sm font-extrabold text-slate-700">
                                        {status ===
                                        "ABSENT"
                                          ? "AB"
                                          : formatMarks(
                                              mark?.marks_obtained
                                            )}
                                      </p>

                                      <div className="mt-2">
                                        <StatusBadge
                                          status={
                                            status
                                          }
                                        />
                                      </div>
                                    </td>
                                  );
                                }
                              )}

                              <td className="px-4 py-4 text-center">
                                <p className="font-extrabold text-[#075e59]">
                                  {formatMarks(
                                    obtained
                                  )}
                                </p>

                                <p className="text-[11px] text-slate-400">
                                  /{" "}
                                  {formatMarks(
                                    maximum
                                  )}
                                </p>
                              </td>

                              <td className="px-4 py-4 text-center text-xs font-bold text-slate-700">
                                {pending
                                  ? "—"
                                  : `${percentage}%`}
                              </td>

                              <td className="px-4 py-4 text-center">
                                <StatusBadge
                                  status={result}
                                />
                              </td>
                            </tr>
                          );
                        }
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="border-t border-slate-100 bg-slate-50/50 p-4 text-xs leading-5 text-slate-500">
                This is an examination marks summary
                for the displayed configured subjects,
                not a final semester grade or CGPA.
                Pending marks must be completed before
                publication.
              </div>
            </section>

            {/* PUBLICATION INFORMATION */}

            <div className="flex items-start gap-3 rounded-xl border border-[#075e59]/10 bg-[#f5f1e7]/60 p-4">
              <ShieldCheck
                size={21}
                className="shrink-0 text-[#075e59]"
              />

              <div>
                <p className="text-sm font-bold text-[#075e59]">
                  Secure Result Publication
                </p>

                <p className="mt-1 text-xs leading-6 text-slate-600">
                  Published examination results become
                  available through the student results
                  API. Published marks cannot be edited
                  through normal marks entry. Draft
                  results remain hidden from students.
                </p>
              </div>
            </div>
          </>
        )}

      {/* PUBLICATION CONFIRMATION MODAL */}

      {confirmIds.length > 0 && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="publication-dialog-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#075e59]/10 text-[#075e59]">
                  <ShieldCheck size={26} />
                </div>

                <div>
                  <h2
                    id="publication-dialog-title"
                    className="text-lg font-extrabold text-[#075e59]"
                  >
                    Confirm Publication
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Review your selected assessments.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={publishing}
                onClick={() => setConfirmIds([])}
                aria-label="Close confirmation"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 p-5">

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#f5f1e7]/60 p-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Degree Program
                  </p>

                  <p className="mt-1 text-sm font-bold text-[#075e59]">
                    {selectedProgram?.program_name}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Examination
                  </p>

                  <p className="mt-1 text-sm font-bold text-[#075e59]">
                    {selectedExam?.exam_name}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Semester
                  </p>

                  <p className="mt-1 text-xs font-bold text-[#075e59]">
                    {selectedSemester?.semester_name}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Selected Subjects
                  </p>

                  <p className="mt-1 text-sm font-bold text-[#075e59]">
                    {confirmIds.length}
                  </p>
                </div>
              </div>

              <div className="max-h-52 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                {confirmationRows.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-3 p-3"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        size={17}
                        className="shrink-0 text-emerald-600"
                      />

                      <div>
                        <p className="text-xs font-bold text-slate-700">
                          {row.subject_name}
                        </p>

                        <p className="mt-1 text-[10px] text-slate-500">
                          {row.completed} / {row.total}
                          {" marks completed"}
                        </p>
                      </div>
                    </div>

                    <StatusBadge status="READY" />
                  </div>
                ))}
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <AlertCircle
                  size={18}
                  className="shrink-0 text-amber-600"
                />

                <p className="text-xs leading-5 text-amber-800">
                  Published results will become visible
                  to eligible students. Verify the marks
                  carefully before confirming. Normal
                  marks editing will be disabled after
                  publication.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 p-5">
              <button
                type="button"
                disabled={publishing}
                onClick={() => setConfirmIds([])}
                className={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={publishing}
                onClick={publishResults}
                className={primaryButton}
              >
                {publishing ? (
                  <Loader2
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <CheckCheck size={17} />
                )}

                {publishing
                  ? "Publishing Results..."
                  : "Confirm & Publish"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
