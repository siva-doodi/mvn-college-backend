
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  ClipboardList,
  RefreshCw,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Download,
  Search,
  Users,
  X,
  BookOpen,
  SlidersHorizontal,
  LockKeyhole,
  Table2,
  GraduationCap,
  ArrowRight,
  Info,
  Upload,
} from "lucide-react";

// ======================================================
// API CONFIGURATION
// ======================================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const API = `${API_BASE}/api/academics/admin`;

const card =
  "rounded-2xl bg-white shadow-sm ring-1 ring-[#075e59]/10";

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10 disabled:cursor-not-allowed disabled:bg-slate-50";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#075e59] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#064b47] disabled:cursor-not-allowed disabled:opacity-40";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[#075e59]/15 bg-white px-4 py-2.5 text-sm font-semibold text-[#075e59] transition hover:bg-[#075e59]/5 disabled:cursor-not-allowed disabled:opacity-40";

const EMPTY_MASTER = {
  programs: [],
  sessions: [],
  regulations: [],
  programRegulations: [],
  semesters: [],
  subjects: [],
  subjectTypes: [],
  examTypes: [],
  assessments: [],
  enrollments: [],
};

const EMPTY_FILTERS = {
  academic_session_id: "",
  program_id: "",
  regulation_id: "",
  year_number: "",
  semester_id: "",
  exam_type_id: "",
};

const same = (a, b) => String(a) === String(b);

const markKey = (studentId, assessmentId) =>
  `${studentId}:${assessmentId}`;

// ======================================================
// API REQUEST
// ======================================================

async function apiRequest(path, options = {}) {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("admin_token")
      : "";

  if (!token) {
    throw new Error("Admin login token not found.");
  }

  const response = await fetch(`${API}${path}`, {
    ...options,

    headers: {
      Authorization: `Bearer ${token}`,

      ...(typeof options.body === "string" &&
      !options.headers?.["Content-Type"]
        ? { "Content-Type": "application/json" }
        : {}),

      ...options.headers,
    },

    cache: "no-store",
  });

  const contentType =
    response.headers.get("content-type") || "";

  if (
    response.ok &&
    (
      contentType.includes("text/csv") ||
      contentType.includes("spreadsheetml")
    )
  ) {
    return response.blob();
  }

  const result = await response.json().catch(() => ({}));

  if (!response.ok || !result.success) {
    const error = new Error(
      result.message || "API request failed."
    );

    error.details = result.data;

    throw error;
  }

  return result;
}

// ======================================================
// HELPERS
// ======================================================

function studentName(student) {
  return [student.first_name, student.last_name]
    .filter(Boolean)
    .join(" ");
}

function yearLabel(year) {
  const names = {
    1: "First Year",
    2: "Second Year",
    3: "Third Year",
    4: "Fourth Year",
    5: "Fifth Year",
    6: "Sixth Year",
  };

  return names[year] || `Year ${year}`;
}

function formatNumber(value) {
  if (value === null || value === undefined) {
    return "—";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return Number(number.toFixed(2)).toString();
}

function getSavedValue(record) {
  if (!record) return "";

  if (
    String(record.result_status).toUpperCase() ===
    "ABSENT"
  ) {
    return "AB";
  }

  if (
    record.marks_obtained === null ||
    record.marks_obtained === undefined
  ) {
    return "";
  }

  return String(record.marks_obtained);
}

function getMarkStatus(value, assessment) {
  const raw = String(value ?? "").trim();

  if (!raw) return "PENDING";

  if (raw.toUpperCase() === "AB") {
    return "ABSENT";
  }

  const maximum = Number(assessment.maximum_marks);
  const minimum = Number(assessment.minimum_pass_marks);
  const marks = Number(raw);

  if (
    assessment.maximum_marks === null ||
    assessment.minimum_pass_marks === null ||
    !Number.isFinite(maximum) ||
    !Number.isFinite(minimum) ||
    maximum <= 0 ||
    minimum < 0 ||
    minimum > maximum ||
    !/^\d+(\.\d{1,2})?$/.test(raw) ||
    !Number.isFinite(marks) ||
    marks < 0 ||
    marks > maximum
  ) {
    return "INVALID";
  }

  return marks >= minimum ? "PASS" : "FAIL";
}

function getStudentSummary(
  student,
  assessments,
  values,
  records
) {
  let total = 0;
  let maximum = 0;
  let passed = 0;
  let failed = 0;
  let absent = 0;
  let pending = 0;
  let invalid = 0;
  let unavailable = 0;

  assessments.forEach((assessment) => {
    const key = markKey(
      student.student_id,
      assessment.id
    );

    if (!records[key]) {
      unavailable++;
      return;
    }

    const raw = values[key] ?? "";
    const status = getMarkStatus(raw, assessment);

    maximum += Number(assessment.maximum_marks) || 0;

    if (status === "PASS") {
      passed++;
      total += Number(raw);
    } else if (status === "FAIL") {
      failed++;
      total += Number(raw);
    } else if (status === "ABSENT") {
      absent++;
    } else if (status === "INVALID") {
      invalid++;
    } else {
      pending++;
    }
  });

  const complete =
    assessments.length > 0 &&
    !pending &&
    !invalid &&
    !unavailable;

  const percentage =
    complete && maximum > 0
      ? ((total / maximum) * 100).toFixed(2)
      : null;

  let status = "PENDING";

  if (invalid) status = "INVALID";
  else if (unavailable) status = "PENDING";
  else if (pending) status = "PENDING";
  else if (absent) status = "ABSENT";
  else if (failed) status = "FAIL";
  else if (passed) status = "PASS";

  return {
    total,
    maximum,
    percentage,
    passed,
    failed,
    absent,
    pending,
    invalid,
    unavailable,
    status,
  };
}

function csvCell(value) {
  let text = String(value ?? "");

  // Prevent spreadsheet formula injection.
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ======================================================
// REUSABLE COMPONENTS
// ======================================================

function StatusBadge({ status }) {
  const value = String(
    status || "PENDING"
  ).toUpperCase();

  const styles = {
    PASS: "bg-emerald-50 text-emerald-700",
    FAIL: "bg-rose-50 text-rose-700",
    ABSENT: "bg-orange-50 text-orange-700",
    PENDING: "bg-amber-50 text-amber-700",
    INVALID: "bg-rose-50 text-rose-700",
    DRAFT: "bg-blue-50 text-blue-700",
    PUBLISHED: "bg-emerald-50 text-emerald-700",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-md px-2 py-1 text-[10px] font-bold ${
        styles[value] ||
        "bg-slate-100 text-slate-600"
      }`}
    >
      {value}
    </span>
  );
}

function SelectField({
  label,
  value,
  onChange,
  disabled,
  placeholder,
  children,
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-semibold text-slate-600">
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
        <option value="">
          {placeholder || `Select ${label}`}
        </option>

        {children}
      </select>
    </label>
  );
}

function SectionHeading({
  icon: Icon,
  title,
  description,
  action,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#075e59]/10 text-[#075e59]">
          <Icon size={20} />
        </div>

        <div>
          <h2 className="text-base font-bold text-[#075e59]">
            {title}
          </h2>

          {description && (
            <p className="mt-0.5 text-xs text-slate-500">
              {description}
            </p>
          )}
        </div>
      </div>

      {action}
    </div>
  );
}

function Metric({
  label,
  value,
  icon: Icon,
  color = "text-[#075e59]",
}) {
  return (
    <div className="flex items-center justify-between gap-3 p-4">
      <div>
        <p className="text-xs font-medium text-slate-500">
          {label}
        </p>

        <p className={`mt-1 text-2xl font-extrabold ${color}`}>
          {value}
        </p>
      </div>

      {Icon && (
        <Icon size={21} className={color} />
      )}
    </div>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="px-5 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#075e59]/5">
        <ClipboardList
          size={28}
          className="text-[#075e59]/50"
        />
      </div>

      <h3 className="mt-4 text-sm font-bold text-slate-700">
        {title}
      </h3>

      <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}

// ======================================================
// CONFIRMATION MODAL
// ======================================================

function ConfirmationModal({
  modal,
  busy,
  onClose,
  onConfirm,
}) {
  const cancelRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!modal) return;

    const previousFocus = document.activeElement;
    const oldOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    cancelRef.current?.focus();

    return () => {
      document.body.style.overflow = oldOverflow;
      previousFocus?.focus?.();
    };
  }, [modal]);

  useEffect(() => {
    if (!modal) return;

    function handleKey(event) {
      if (event.key === "Escape" && !busy) {
        onClose();
      }

      if (event.key === "Tab") {
        const elements =
          dialogRef.current?.querySelectorAll(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex="0"]'
          );

        if (!elements?.length) {
          event.preventDefault();
          dialogRef.current?.focus();
          return;
        }

        const first = elements[0];
        const last = elements[elements.length - 1];

        if (
          event.shiftKey &&
          document.activeElement === first
        ) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          document.activeElement === last
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKey);

    return () =>
      document.removeEventListener(
        "keydown",
        handleKey
      );
  }, [modal, busy, onClose]);

  if (!modal) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={() => !busy && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="marks-modal-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl outline-none"
      >
        <div className="h-1.5 bg-[#075e59]" />

        <div className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#075e59]/10 text-[#075e59]">
              {modal.type === "discard" ? (
                <AlertCircle size={25} />
              ) : (
                <Save size={25} />
              )}
            </div>

            <button
              onClick={onClose}
              disabled={busy}
              aria-label="Close confirmation"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-40"
            >
              <X size={19} />
            </button>
          </div>

          <h2
            id="marks-modal-title"
            className="mt-4 text-xl font-extrabold text-[#075e59]"
          >
            {modal.title}
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            {modal.description}
          </p>

          {modal.count !== undefined && (
            <div className="mt-4 flex items-center justify-between rounded-xl border border-[#075e59]/10 bg-[#f5f1e7]/50 p-4">
              <span className="text-sm font-semibold text-slate-600">
                Marks to save
              </span>

              <span className="text-xl font-extrabold text-[#075e59]">
                {modal.count}
              </span>
            </div>
          )}

          {modal.type !== "discard" && (
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              <Info size={16} className="mt-0.5 shrink-0" />

              <span>
                Existing draft marks may be updated.
                Published assessments cannot be modified.
              </span>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4">
          <button
            ref={cancelRef}
            onClick={onClose}
            disabled={busy}
            className={secondaryButton}
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            disabled={busy}
            className={primaryButton}
          >
            {busy ? (
              <Loader2
                size={16}
                className="animate-spin"
              />
            ) : modal.type === "discard" ? (
              <ArrowRight size={16} />
            ) : (
              <CheckCircle2 size={16} />
            )}

            {busy
              ? "Saving..."
              : modal.confirmText || "Confirm & Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ======================================================
// MAIN PAGE
// ======================================================

export default function StudentMarksEntryPage() {
  const [master, setMaster] = useState(EMPTY_MASTER);

  const [filters, setFilters] =
    useState(EMPTY_FILTERS);

  const [viewMode, setViewMode] =
    useState("all");

  const [assessmentId, setAssessmentId] =
    useState("");

  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState({});
  const [values, setValues] = useState({});
  const [originalValues, setOriginalValues] =
    useState({});

  const [search, setSearch] = useState("");
  const [resultFilter, setResultFilter] =
    useState("ALL");

  const [loading, setLoading] = useState(true);
  const [loadingMarks, setLoadingMarks] =
    useState(false);

  const [loadedScope, setLoadedScope] =
    useState("");

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modal, setModal] = useState(null);

  // Existing single-subject CSV upload support.
  const [showCSV, setShowCSV] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [csvText, setCsvText] = useState("");
  const [csvPreview, setCsvPreview] =
    useState(null);

  const [csvBusy, setCsvBusy] = useState(false);

  const requestSequence = useRef(0);
  const csvInputRef = useRef(null);
  const messageRef = useRef(null);
  const actionLock = useRef(false);

  const busy =
    loading ||
    loadingMarks ||
    saving ||
    csvBusy;

  // ====================================================
  // LOAD MASTER DATA
  // ====================================================

  const loadMaster = useCallback(async () => {
    setLoading(true);

    try {
      const result = await apiRequest(
        "/bulk-marks/excel/master-data"
      );

      const data = {
        ...EMPTY_MASTER,
        ...(result.data || {}),
      };

      setMaster(data);

      setFilters((previous) => {
        if (previous.academic_session_id) {
          return previous;
        }

        const current = data.sessions.find(
          (item) => Number(item.is_current) === 1
        );

        return {
          ...previous,
          academic_session_id: current
            ? String(current.id)
            : "",
        };
      });

      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMaster();

    return () => {
      requestSequence.current++;
    };
  }, [loadMaster]);

  // ====================================================
  // DYNAMIC ACADEMIC FILTERS
  // ====================================================

  const availablePrograms = useMemo(() => {
    if (!filters.academic_session_id) return [];

    const mappings = master.programRegulations.filter(
      (item) =>
        same(
          item.academic_session_id,
          filters.academic_session_id
        )
    );

    return master.programs.filter((program) =>
      mappings.some((item) =>
        same(item.program_id, program.id)
      )
    );
  }, [master, filters.academic_session_id]);

  const availableRegulations = useMemo(() => {
    const mappings = master.programRegulations.filter(
      (item) =>
        same(item.program_id, filters.program_id) &&
        same(
          item.academic_session_id,
          filters.academic_session_id
        )
    );

    return master.regulations.filter((regulation) =>
      mappings.some((item) =>
        same(item.regulation_id, regulation.id)
      )
    );
  }, [
    master,
    filters.program_id,
    filters.academic_session_id,
  ]);

  const availableYears = useMemo(() => {
    return [
      ...new Set(
        master.semesters
          .filter((item) =>
            same(item.program_id, filters.program_id)
          )
          .map((item) => Number(item.year_number))
      ),
    ].sort((a, b) => a - b);
  }, [master.semesters, filters.program_id]);

  const availableSemesters = useMemo(() => {
    return master.semesters
      .filter(
        (item) =>
          same(item.program_id, filters.program_id) &&
          same(item.year_number, filters.year_number)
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

  const academicReady = Boolean(
    filters.academic_session_id &&
    filters.program_id &&
    filters.regulation_id &&
    filters.year_number &&
    filters.semester_id &&
    filters.exam_type_id &&
    availablePrograms.some((item) =>
      same(item.id, filters.program_id)
    ) &&
    availableRegulations.some((item) =>
      same(item.id, filters.regulation_id)
    ) &&
    availableSemesters.some((item) =>
      same(item.id, filters.semester_id)
    ) &&
    master.examTypes.some((item) =>
      same(item.id, filters.exam_type_id)
    )
  );

  const scopedAssessments = useMemo(() => {
    if (!academicReady) return [];

    const fields = [
      "academic_session_id",
      "program_id",
      "regulation_id",
      "semester_id",
      "exam_type_id",
    ];

    return master.assessments
      .filter((assessment) =>
        fields.every((field) =>
          same(assessment[field], filters[field])
        )
      )
      .sort((a, b) =>
        String(a.subject_code || "").localeCompare(
          String(b.subject_code || "")
        )
      );
  }, [master.assessments, filters, academicReady]);

  const selectedAssessment =
    scopedAssessments.find((item) =>
      same(item.id, assessmentId)
    ) || null;

  const visibleAssessments = useMemo(() => {
    if (viewMode === "all") {
      return scopedAssessments;
    }

    return selectedAssessment
      ? [selectedAssessment]
      : [];
  }, [
    viewMode,
    scopedAssessments,
    selectedAssessment,
  ]);

  const scopeKey = academicReady
    ? Object.values(filters).join(":") +
      "|" +
      scopedAssessments
        .map((item) => item.id)
        .join(",")
    : "";

  const dataReady =
    Boolean(scopeKey) &&
    loadedScope === scopeKey &&
    !loadingMarks;

  // ====================================================
  // LOAD STUDENTS AND SAVED MARKS
  // ====================================================

  const loadMarks = useCallback(
    async (assessments, currentScope) => {
      const sequence = ++requestSequence.current;

      setLoadedScope("");
      setStudents([]);
      setRecords({});
      setValues({});
      setOriginalValues({});

      if (!assessments.length) {
        setLoadingMarks(false);
        return;
      }

      setLoadingMarks(true);

      try {
        const results = [];

        // Limit simultaneous API requests.
        for (
          let index = 0;
          index < assessments.length;
          index += 6
        ) {
          const batch = assessments.slice(
            index,
            index + 6
          );

          const response = await Promise.all(
            batch.map((assessment) =>
              apiRequest(
                `/assessments/${assessment.id}/students`
              )
            )
          );

          results.push(...response);

          if (
            sequence !== requestSequence.current
          ) {
            return;
          }
        }

        const studentMap = new Map();
        const nextRecords = {};
        const nextValues = {};

        results.forEach((result) => {
          const assessment = result.data?.assessment;

          if (!assessment) return;

          const list = result.data?.students || [];

          list.forEach((student) => {
            studentMap.set(
              String(student.student_id),
              student
            );

            const key = markKey(
              student.student_id,
              assessment.id
            );

            nextRecords[key] = {
              ...student,
              assessment_id: assessment.id,
              publication_status:
                assessment.publication_status,
            };

            nextValues[key] = getSavedValue(student);
          });
        });

        const nextStudents = [
          ...studentMap.values(),
        ].sort((a, b) =>
          String(a.roll_number).localeCompare(
            String(b.roll_number),
            undefined,
            { numeric: true }
          )
        );

        if (
          sequence !== requestSequence.current
        ) {
          return;
        }

        setStudents(nextStudents);
        setRecords(nextRecords);
        setValues(nextValues);
        setOriginalValues({ ...nextValues });
        setLoadedScope(currentScope);
      } catch (err) {
        if (
          sequence === requestSequence.current
        ) {
          setError(err.message);
        }
      } finally {
        if (
          sequence === requestSequence.current
        ) {
          setLoadingMarks(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    loadMarks(scopedAssessments, scopeKey);

    return () => {
      requestSequence.current++;
    };
  }, [scopeKey, scopedAssessments, loadMarks]);

  // ====================================================
  // TRACK UNSAVED MARKS
  // ====================================================

  const dirtyEntries = useMemo(() => {
    const entries = [];

    students.forEach((student) => {
      scopedAssessments.forEach((assessment) => {
        const key = markKey(
          student.student_id,
          assessment.id
        );

        const record = records[key];

        if (
          !record ||
          assessment.publication_status !== "DRAFT" ||
          record.publication_status !== "DRAFT"
        ) {
          return;
        }

        const current = String(
          values[key] ?? ""
        ).trim();

        const original = String(
          originalValues[key] ?? ""
        ).trim();

        const equivalent =
          current === original ||
          (
            current !== "" &&
            original !== "" &&
            Number.isFinite(Number(current)) &&
            Number.isFinite(Number(original)) &&
            Number(current) === Number(original)
          );

        if (!equivalent) {
          entries.push({
            key,
            student,
            assessment,
            value: current,
          });
        }
      });
    });

    return entries;
  }, [
    students,
    scopedAssessments,
    records,
    values,
    originalValues,
  ]);

  useEffect(() => {
    if (!dirtyEntries.length) return;

    function beforeUnload(event) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener(
      "beforeunload",
      beforeUnload
    );

    return () =>
      window.removeEventListener(
        "beforeunload",
        beforeUnload
      );
  }, [dirtyEntries.length]);

  function guardChanges(action) {
    if (busy) return;

    if (dirtyEntries.length) {
      setModal({
        type: "discard",
        title: "Discard unsaved changes?",
        description:
          "You have unsaved marks. Continuing will discard these changes.",
        confirmText: "Discard & Continue",
        action,
      });

      return;
    }

    action();
  }

  function resetCSV() {
    setCsvFile(null);
    setCsvText("");
    setCsvPreview(null);

    if (csvInputRef.current) {
      csvInputRef.current.value = "";
    }
  }

  function changeFilter(name, value) {
    guardChanges(() => {
      setError("");
      setSuccess("");
      setSearch("");
      setResultFilter("ALL");
      setAssessmentId("");
      setShowCSV(false);
      resetCSV();

      setFilters((previous) => {
        const next = {
          ...previous,
          [name]: value,
        };

        if (name === "academic_session_id") {
          next.program_id = "";
          next.regulation_id = "";
          next.year_number = "";
          next.semester_id = "";
          next.exam_type_id = "";
        }

        if (name === "program_id") {
          next.regulation_id = "";
          next.year_number = "";
          next.semester_id = "";
          next.exam_type_id = "";

          const ids = [
            ...new Set(
              master.programRegulations
                .filter(
                  (item) =>
                    same(item.program_id, value) &&
                    same(
                      item.academic_session_id,
                      previous.academic_session_id
                    ) &&
                    master.regulations.some(
                      (regulation) =>
                        same(
                          regulation.id,
                          item.regulation_id
                        )
                    )
                )
                .map((item) =>
                  String(item.regulation_id)
                )
            ),
          ];

          if (ids.length === 1) {
            next.regulation_id = ids[0];
          }
        }

        if (name === "regulation_id") {
          next.year_number = "";
          next.semester_id = "";
          next.exam_type_id = "";
        }

        if (name === "year_number") {
          next.semester_id = "";
          next.exam_type_id = "";
        }

        if (name === "semester_id") {
          next.exam_type_id = "";
        }

        return next;
      });
    });
  }

  function refresh() {
    guardChanges(() => {
      setError("");
      setSuccess("");
      resetCSV();

      loadMaster();
    });
  }

  // ====================================================
  // STUDENT SUMMARY AND SEARCH
  // ====================================================

  const displayStudents = useMemo(() => {
    if (!dataReady || !visibleAssessments.length) {
      return [];
    }

    return students.filter((student) =>
      visibleAssessments.some(
        (assessment) =>
          records[
            markKey(
              student.student_id,
              assessment.id
            )
          ]
      )
    );
  }, [
    dataReady,
    students,
    records,
    visibleAssessments,
  ]);

  const studentSummaries = useMemo(() => {
    const map = {};

    displayStudents.forEach((student) => {
      map[student.student_id] = getStudentSummary(
        student,
        visibleAssessments,
        values,
        records
      );
    });

    return map;
  }, [
    displayStudents,
    visibleAssessments,
    values,
    records,
  ]);

  const filteredStudents = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return displayStudents.filter((student) => {
      const matchesSearch = [
        student.first_name,
        student.last_name,
        student.roll_number,
        student.registration_number,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(keyword);

      const summary =
        studentSummaries[student.student_id];

      const matchesResult =
        resultFilter === "ALL" ||
        (
          resultFilter === "FAIL"
            ? summary.failed > 0
            : resultFilter === "ABSENT"
            ? summary.absent > 0
            : resultFilter === "PENDING"
            ? summary.pending > 0 ||
              summary.unavailable > 0
            : summary.status === resultFilter
        );

      return matchesSearch && matchesResult;
    });
  }, [
    displayStudents,
    studentSummaries,
    search,
    resultFilter,
  ]);

  const metrics = useMemo(() => {
    let saved = 0;
    let pending = 0;
    let passed = 0;
    let failed = 0;
    let absent = 0;

    displayStudents.forEach((student) => {
      visibleAssessments.forEach((assessment) => {
        const key = markKey(
          student.student_id,
          assessment.id
        );

        if (!records[key]) return;

        const status = getMarkStatus(
          originalValues[key],
          assessment
        );

        if (
          status === "PASS" ||
          status === "FAIL" ||
          status === "ABSENT"
        ) {
          saved++;
        } else {
          pending++;
        }

        if (status === "PASS") passed++;
        if (status === "FAIL") failed++;
        if (status === "ABSENT") absent++;
      });
    });

    return {
      saved,
      pending,
      passed,
      failed,
      absent,
    };
  }, [
    displayStudents,
    visibleAssessments,
    records,
    originalValues,
  ]);

  // ====================================================
  // MANUAL MARKS EDITING
  // ====================================================

  function updateMark(student, assessment, value) {
    const key = markKey(
      student.student_id,
      assessment.id
    );

    if (
      !dataReady ||
      busy ||
      !records[key] ||
      assessment.publication_status !== "DRAFT" ||
      records[key].publication_status !== "DRAFT"
    ) {
      return;
    }

    setValues((previous) => ({
      ...previous,
      [key]: value,
    }));

    setSuccess("");
  }

  function requestSave(entries) {
    if (!entries.length || busy || !dataReady) {
      return;
    }

    setError("");
    setSuccess("");

    for (const entry of entries) {
      const status = getMarkStatus(
        entry.value,
        entry.assessment
      );

      if (
        status === "INVALID" ||
        status === "PENDING" ||
        status === "ABSENT"
      ) {
        setError(
          `${studentName(entry.student)} — ${
            entry.assessment.subject_name
          }: Enter valid numeric marks between 0 and ${
            entry.assessment.maximum_marks
          }. Use Excel bulk upload to record absence.`
        );

        messageRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });

        return;
      }
    }

    setModal({
      type: "save",
      title: "Confirm marks submission",
      description:
        "Please verify the entered marks before saving. These marks will remain draft results until publication.",
      count: entries.length,
      entries,
    });
  }

  async function saveEntries(entries) {
    if (actionLock.current) return;

    actionLock.current = true;
    setSaving(true);
    setError("");
    setSuccess("");

    const completed = [];
    const failures = [];

    try {
      // Existing manual marks API saves one entry at a time.
      for (const entry of entries) {
        try {
          await apiRequest(
            `/assessments/${entry.assessment.id}/marks/${entry.student.student_id}`,
            {
              method: "PUT",
              body: JSON.stringify({
                marks_obtained: Number(entry.value),
              }),
            }
          );

          completed.push(entry);
        } catch (err) {
          failures.push(
            `${studentName(entry.student)} — ${
              entry.assessment.subject_name
            }: ${err.message}`
          );
        }
      }

      if (completed.length) {
        setOriginalValues((previous) => {
          const next = { ...previous };

          completed.forEach((entry) => {
            next[entry.key] = entry.value;
          });

          return next;
        });

        setRecords((previous) => {
          const next = { ...previous };

          completed.forEach((entry) => {
            next[entry.key] = {
              ...next[entry.key],
              marks_obtained: Number(entry.value),
              result_status: getMarkStatus(
                entry.value,
                entry.assessment
              ),
            };
          });

          return next;
        });

        setSuccess(
          `${completed.length} mark(s) saved successfully.`
        );
      }

      if (failures.length) {
        setError(
          `${failures.length} mark(s) could not be saved. ` +
          failures.join(" | ")
        );
      }
    } finally {
      setSaving(false);
      setModal(null);
      actionLock.current = false;

      messageRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }

  function saveStudent(student) {
    const entries = dirtyEntries.filter(
      (entry) =>
        same(
          entry.student.student_id,
          student.student_id
        ) &&
        visibleAssessments.some((assessment) =>
          same(assessment.id, entry.assessment.id)
        )
    );

    requestSave(entries);
  }

  // ====================================================
  // EXPORT SAVED MARKS
  // ====================================================

  function exportMarks() {
    if (
      !dataReady ||
      !filteredStudents.length ||
      !visibleAssessments.length
    ) {
      return;
    }

    const headers = [
      "Roll Number",
      "Registration Number",
      "Student Name",

      ...visibleAssessments.map(
        (assessment) =>
          `${assessment.subject_name} [A${assessment.id}]`
      ),

      "Total",
      "Maximum",
      "Percentage",
      "Assessment Result",
    ];

    const rows = filteredStudents.map((student) => {
      const summary = getStudentSummary(
        student,
        visibleAssessments,
        originalValues,
        records
      );

      return [
        student.roll_number,
        student.registration_number,
        studentName(student),

        ...visibleAssessments.map(
          (assessment) =>
            originalValues[
              markKey(
                student.student_id,
                assessment.id
              )
            ] ?? ""
        ),

        formatNumber(summary.total),
        formatNumber(summary.maximum),
        summary.percentage ?? "",
        summary.status,
      ];
    });

    const csv = [headers, ...rows]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");

    const program = master.programs.find(
      (item) => same(item.id, filters.program_id)
    );

    const exam = master.examTypes.find(
      (item) => same(item.id, filters.exam_type_id)
    );

    const semester = availableSemesters.find(
      (item) => same(item.id, filters.semester_id)
    );

    const filename = (
      `${program?.program_code || "Program"}_` +
      `Year${filters.year_number}_` +
      `Sem${semester?.semester_number || ""}_` +
      `${exam?.exam_code || "Exam"}_Saved_Marks.csv`
    ).replace(/[^a-zA-Z0-9_.-]/g, "_");

    downloadBlob(
      new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8;",
      }),
      filename
    );

    setSuccess(
      "Saved marks exported successfully."
    );
  }

  // ====================================================
  // EXISTING SINGLE-SUBJECT CSV FUNCTIONALITY
  // ====================================================

  async function downloadCSVTemplate() {
    if (
      !selectedAssessment ||
      selectedAssessment.publication_status !==
        "DRAFT" ||
      busy
    ) {
      return;
    }

    setCsvBusy(true);
    setError("");

    try {
      const blob = await apiRequest(
        `/bulk-marks/${assessmentId}/template`
      );

      downloadBlob(
        blob,
        `assessment-${assessmentId}-marks.csv`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setCsvBusy(false);
    }
  }

  async function handleCSVFile(event) {
    const file = event.target.files?.[0];

    resetCSV();
    setError("");
    setSuccess("");

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please select a CSV file.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Maximum CSV file size is 2 MB.");
      return;
    }

    setCsvBusy(true);

    try {
      const text = await file.text();

      setCsvFile(file);
      setCsvText(text);
    } catch {
      setError("Unable to read CSV file.");
    } finally {
      setCsvBusy(false);
    }
  }

  async function previewCSV() {
    if (!csvText || !assessmentId || busy) return;

    setCsvBusy(true);
    setCsvPreview(null);
    setError("");

    try {
      const result = await apiRequest(
        `/bulk-marks/${assessmentId}/preview`,
        {
          method: "POST",
          headers: {
            "Content-Type": "text/csv",
          },
          body: csvText,
        }
      );

      setCsvPreview({
        rows: result.data?.rows || [],
        errors: [],
      });
    } catch (err) {
      setError(err.message);

      if (err.details) {
        setCsvPreview({
          rows: err.details.rows || [],
          errors: err.details.errors || [],
        });
      }
    } finally {
      setCsvBusy(false);
    }
  }

  async function importCSV() {
    if (actionLock.current) return;

    actionLock.current = true;
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await apiRequest(
        `/bulk-marks/${assessmentId}/import`,
        {
          method: "POST",
          headers: {
            "Content-Type": "text/csv",
          },
          body: csvText,
        }
      );

      resetCSV();

      await loadMarks(
        scopedAssessments,
        scopeKey
      );

      setSuccess(
        result.message ||
        "CSV marks imported successfully."
      );
    } catch (err) {
      setError(err.message);
      setCsvPreview(null);
    } finally {
      setSaving(false);
      setModal(null);
      actionLock.current = false;
    }
  }

  function confirmModal() {
    if (!modal || saving) return;

    if (modal.type === "discard") {
      const action = modal.action;

      setValues({ ...originalValues });
      setModal(null);

      action?.();
      return;
    }

    if (modal.type === "csv") {
      importCSV();
      return;
    }

    saveEntries(modal.entries || []);
  }

  // ====================================================
  // PAGE UI
  // ====================================================

  return (
    <div className="min-w-0 space-y-5 pb-12">
      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-semibold text-slate-500">
            Examination Management / Student Marks
          </p>

          <h1 className="text-2xl font-extrabold tracking-tight text-[#075e59] sm:text-3xl">
            Student Marks Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            View, manage and verify year-wise examination marks.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={refresh}
            disabled={busy}
            className={secondaryButton}
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <Link
            href="/examinations"
            onClick={(event) => {
              if (busy) {
                event.preventDefault();
                return;
              }

              if (dirtyEntries.length) {
                event.preventDefault();

                guardChanges(() => {
                  window.location.href =
                    "/examinations";
                });
              }
            }}
            className={primaryButton}
          >
            <FileSpreadsheet size={17} />
            Excel Bulk Upload
          </Link>
        </div>
      </div>

      {/* PROFESSIONAL MESSAGES */}

      <div
        ref={messageRef}
        className="scroll-mt-24 space-y-2"
      >
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
          >
            <AlertCircle
              size={19}
              className="shrink-0"
            />

            <div className="min-w-0 flex-1">
              <p className="font-bold">
                Action requires attention
              </p>

              <p className="mt-1 break-words text-xs leading-5">
                {error}
              </p>
            </div>

            <button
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
            className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-700"
          >
            <CheckCircle2
              size={19}
              className="shrink-0"
            />

            <span className="flex-1">
              {success}
            </span>

            <button
              onClick={() => setSuccess("")}
              aria-label="Dismiss success message"
            >
              <X size={17} />
            </button>
          </div>
        )}
      </div>

      {/* ACADEMIC FILTERS */}

      <section className={card}>
        <SectionHeading
          icon={SlidersHorizontal}
          title="1. Select Academic Configuration"
          description="Choose the program, academic year and examination."
        />

        <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
          <SelectField
            label="Academic Session"
            value={filters.academic_session_id}
            onChange={(value) =>
              changeFilter(
                "academic_session_id",
                value
              )
            }
            disabled={busy}
          >
            {master.sessions.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.session_name}
              </option>
            ))}
          </SelectField>

          <SelectField
            label="Degree Program"
            value={filters.program_id}
            onChange={(value) =>
              changeFilter("program_id", value)
            }
            disabled={
              busy || !filters.academic_session_id
            }
          >
            {availablePrograms.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.program_name}
              </option>
            ))}
          </SelectField>

          <SelectField
            label="Academic Regulation"
            value={filters.regulation_id}
            onChange={(value) =>
              changeFilter("regulation_id", value)
            }
            disabled={busy || !filters.program_id}
          >
            {availableRegulations.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.regulation_code} -{" "}
                {item.regulation_name}
              </option>
            ))}
          </SelectField>

          <SelectField
            label="Student Year"
            value={filters.year_number}
            onChange={(value) =>
              changeFilter("year_number", value)
            }
            disabled={
              busy || !filters.regulation_id
            }
          >
            {availableYears.map((year) => (
              <option key={year} value={year}>
                {yearLabel(year)}
              </option>
            ))}
          </SelectField>

          <SelectField
            label="Semester"
            value={filters.semester_id}
            onChange={(value) =>
              changeFilter("semester_id", value)
            }
            disabled={busy || !filters.year_number}
          >
            {availableSemesters.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.semester_name}
              </option>
            ))}
          </SelectField>

          <SelectField
            label="Examination Type"
            value={filters.exam_type_id}
            onChange={(value) =>
              changeFilter("exam_type_id", value)
            }
            disabled={busy || !filters.semester_id}
          >
            {master.examTypes.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.exam_name}
              </option>
            ))}
          </SelectField>
        </div>

        {filters.academic_session_id &&
          !availablePrograms.length &&
          !loading && (
            <div className="mx-5 mb-5 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
              No degree programs are mapped to this
              academic session. Configure the program
              regulation mapping in Academic Setup.
            </div>
          )}
      </section>

      {/* VIEW MODE */}

      <section className={`${card} p-3`}>
        <div className="grid gap-2 sm:grid-cols-2">
          <button
            disabled={busy}
            onClick={() => {
              setViewMode("all");
              setShowCSV(false);
              resetCSV();
              setResultFilter("ALL");
            }}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${
              viewMode === "all"
                ? "bg-[#075e59] text-white"
                : "bg-[#f5f1e7]/70 text-[#075e59] hover:bg-[#075e59]/10"
            } disabled:opacity-50`}
          >
            <Table2 size={18} />
            All Subjects View
          </button>

          <button
            disabled={busy}
            onClick={() => {
              setViewMode("individual");
              setResultFilter("ALL");

              if (!selectedAssessment) {
                setAssessmentId(
                  scopedAssessments[0]
                    ? String(scopedAssessments[0].id)
                    : ""
                );
              }
            }}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${
              viewMode === "individual"
                ? "bg-[#075e59] text-white"
                : "bg-[#f5f1e7]/70 text-[#075e59] hover:bg-[#075e59]/10"
            } disabled:opacity-50`}
          >
            <BookOpen size={18} />
            Individual Subject View
          </button>
        </div>
      </section>

      {/* INDIVIDUAL SUBJECT SELECTOR */}

      {academicReady &&
        viewMode === "individual" &&
        scopedAssessments.length > 0 && (
          <section className={`${card} p-4 sm:p-5`}>
            <SelectField
              label="Select Subject / Lab"
              value={assessmentId}
              disabled={busy}
              onChange={(value) => {
                setAssessmentId(value);
                setShowCSV(false);
                resetCSV();
                setResultFilter("ALL");
              }}
            >
              {scopedAssessments.map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                >
                  {item.subject_code} -{" "}
                  {item.subject_name} -{" "}
                  {item.publication_status}
                </option>
              ))}
            </SelectField>

            {selectedAssessment && (
              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Subject Type
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#075e59]">
                    {selectedAssessment.subject_type}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Maximum Marks
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#075e59]">
                    {formatNumber(
                      selectedAssessment.maximum_marks
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Pass Marks
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#075e59]">
                    {formatNumber(
                      selectedAssessment.minimum_pass_marks
                    )}
                  </p>
                </div>

                <div>
                  <p className="mb-1 text-xs text-slate-500">
                    Publication
                  </p>

                  <StatusBadge
                    status={
                      selectedAssessment.publication_status
                    }
                  />
                </div>
              </div>
            )}
          </section>
        )}

      {/* LOADING AND EMPTY STATES */}

      {loading || loadingMarks ? (
        <section className={`${card} py-16 text-center`}>
          <Loader2
            size={28}
            className="mx-auto animate-spin text-[#075e59]"
          />

          <p className="mt-3 text-sm text-slate-500">
            Loading academic marks...
          </p>
        </section>
      ) : !academicReady ? (
        <section className={card}>
          <EmptyState
            title="Select academic configuration"
            description="Choose the academic session, degree program, regulation, year, semester and examination to view student marks."
          />
        </section>
      ) : !scopedAssessments.length ? (
        <section className={card}>
          <EmptyState
            title="No assessments configured"
            description="Configure subjects and maximum marks in Examination Management before entering student marks."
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
      ) : !dataReady ? (
        <section className={card}>
          <EmptyState
            title="Unable to load student marks"
            description="Refresh the page data and try again."
          />
        </section>
      ) : !visibleAssessments.length ? (
        <section className={card}>
          <EmptyState
            title="Select a subject"
            description="Choose an individual subject or switch to All Subjects View."
          />
        </section>
      ) : (
        <>
          {/* SUMMARY METRICS */}

          <section
            className={`${card} grid grid-cols-2 divide-x divide-y divide-slate-100 overflow-hidden xl:grid-cols-4 xl:divide-y-0`}
          >
            <Metric
              label="Eligible Students"
              value={displayStudents.length}
              icon={Users}
            />

            <Metric
              label="Subjects & Labs"
              value={visibleAssessments.length}
              icon={BookOpen}
            />

            <Metric
              label="Saved Marks"
              value={metrics.saved}
              icon={CheckCircle2}
              color="text-emerald-600"
            />

            <Metric
              label="Pending Marks"
              value={metrics.pending}
              icon={ClipboardList}
              color="text-amber-600"
            />
          </section>

          {/* MARKS MANAGEMENT TABLE */}

          <section
            className={`${card} min-w-0 overflow-hidden`}
          >
            <SectionHeading
              icon={GraduationCap}
              title="2. Student Examination Marks"
              description={`${filteredStudents.length} of ${displayStudents.length} students displayed`}
              action={
                <button
                  onClick={exportMarks}
                  disabled={
                    busy ||
                    !filteredStudents.length
                  }
                  className={secondaryButton}
                >
                  <Download size={16} />
                  Export Saved Marks
                </button>
              }
            />

            {/* SEARCH AND RESULT FILTER */}

            <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
              <div className="relative min-w-[200px] flex-1">
                <Search
                  size={17}
                  className="absolute left-3 top-3 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search name, roll number or registration..."
                  className={`${inputClass} pl-10`}
                />
              </div>

              <select
                value={resultFilter}
                onChange={(event) =>
                  setResultFilter(event.target.value)
                }
                className={`${inputClass} sm:w-44`}
                aria-label="Filter results"
              >
                <option value="ALL">
                  All Results
                </option>
                <option value="PASS">
                  Passed
                </option>
                <option value="FAIL">
                  Failed Subject
                </option>
                <option value="ABSENT">
                  Absent
                </option>
                <option value="PENDING">
                  Pending
                </option>
                <option value="INVALID">
                  Invalid Marks
                </option>
              </select>
            </div>

            {/* RESULT SUMMARY */}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-slate-100 bg-slate-50/60 px-4 py-3 text-xs">
              <span className="font-semibold text-emerald-700">
                Passed: {metrics.passed}
              </span>

              <span className="font-semibold text-rose-700">
                Failed: {metrics.failed}
              </span>

              <span className="font-semibold text-orange-700">
                Absent: {metrics.absent}
              </span>

              <span className="font-semibold text-amber-700">
                Pending: {metrics.pending}
              </span>

              {dirtyEntries.length > 0 && (
                <span className="ml-auto font-bold text-blue-700">
                  {dirtyEntries.length} unsaved changes
                </span>
              )}
            </div>

            {visibleAssessments.some(
              (item) =>
                item.publication_status !== "DRAFT"
            ) && (
              <div className="mx-4 mt-4 flex items-start gap-2 rounded-lg border border-amber-100 bg-amber-50 p-3 text-xs text-amber-800">
                <LockKeyhole
                  size={16}
                  className="shrink-0"
                />

                Published assessments are read-only.
                Draft assessments can be edited.
              </div>
            )}

            {!filteredStudents.length ? (
              <EmptyState
                title="No students found"
                description="No eligible students match the selected academic configuration or search filters."
              />
            ) : (
              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-max border-collapse text-left text-sm">
                  <thead className="bg-[#f5f1e7]/70 text-[#075e59]">
                    <tr>
                      <th className="px-4 py-4 text-xs font-bold">
                        S.No
                      </th>

                      <th className="min-w-[190px] px-4 py-4 text-xs font-bold">
                        Student Details
                      </th>

                      {visibleAssessments.map(
                        (assessment) => (
                          <th
                            key={assessment.id}
                            className="min-w-[150px] max-w-[200px] border-l border-[#075e59]/5 px-3 py-3 text-center"
                          >
                            <p className="text-xs font-extrabold">
                              {assessment.subject_code}
                            </p>

                            <p className="mt-1 whitespace-normal text-[11px] font-medium leading-4">
                              {assessment.subject_name}
                            </p>

                            <p className="mt-1 text-[10px] font-normal text-slate-500">
                              Max:{" "}
                              {formatNumber(
                                assessment.maximum_marks
                              )}
                              {" · "}
                              Pass:{" "}
                              {formatNumber(
                                assessment.minimum_pass_marks
                              )}
                            </p>

                            <div className="mt-2">
                              <StatusBadge
                                status={
                                  assessment.publication_status
                                }
                              />
                            </div>
                          </th>
                        )
                      )}

                      <th className="min-w-[100px] px-4 py-4 text-center text-xs font-bold">
                        Total
                      </th>

                      <th className="px-4 py-4 text-center text-xs font-bold">
                        Percentage
                      </th>

                      <th className="px-4 py-4 text-center text-xs font-bold">
                        Result
                      </th>

                      <th className="px-4 py-4 text-center text-xs font-bold">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.map(
                      (student, index) => {
                        const summary =
                          studentSummaries[
                            student.student_id
                          ];

                        const rowDirty =
                          dirtyEntries.some(
                            (entry) =>
                              same(
                                entry.student.student_id,
                                student.student_id
                              ) &&
                              visibleAssessments.some(
                                (assessment) =>
                                  same(
                                    assessment.id,
                                    entry.assessment.id
                                  )
                              )
                          );

                        return (
                          <tr
                            key={student.student_id}
                            className="transition hover:bg-[#075e59]/[0.015]"
                          >
                            <td className="px-4 py-4 text-xs text-slate-500">
                              {index + 1}
                            </td>

                            <td className="px-4 py-4">
                              <p className="font-bold text-slate-800">
                                {studentName(student)}
                              </p>

                              <p className="mt-1 text-xs font-semibold text-[#075e59]">
                                {student.roll_number}
                              </p>

                              <p className="mt-0.5 text-[11px] text-slate-400">
                                {
                                  student.registration_number
                                }
                              </p>
                            </td>

                            {visibleAssessments.map(
                              (assessment) => {
                                const key = markKey(
                                  student.student_id,
                                  assessment.id
                                );

                                const record =
                                  records[key];

                                const raw =
                                  values[key] ?? "";

                                const status =
                                  getMarkStatus(
                                    raw,
                                    assessment
                                  );

                                const editable =
                                  record &&
                                  assessment.publication_status ===
                                    "DRAFT" &&
                                  record.publication_status ===
                                    "DRAFT";

                                const changed =
                                  dirtyEntries.some(
                                    (entry) =>
                                      entry.key === key
                                  );

                                return (
                                  <td
                                    key={assessment.id}
                                    className="border-l border-slate-100 px-3 py-3 text-center"
                                  >
                                    {!record ? (
                                      <span className="text-xs text-slate-400">
                                        Not eligible
                                      </span>
                                    ) : (
                                      <div className="flex flex-col items-center gap-1.5">
                                        <div className="relative">
                                          <input
                                            type="text"
                                            inputMode="decimal"
                                            value={raw}
                                            placeholder="—"
                                            aria-label={`${studentName(student)} ${assessment.subject_name} marks`}
                                            disabled={
                                              !editable ||
                                              busy
                                            }
                                            onChange={(
                                              event
                                            ) =>
                                              updateMark(
                                                student,
                                                assessment,
                                                event.target.value
                                              )
                                            }
                                            className={`w-[88px] rounded-lg border px-2 py-2 text-center text-sm font-bold outline-none transition disabled:bg-slate-50 ${
                                              status ===
                                              "INVALID"
                                                ? "border-rose-400 bg-rose-50 text-rose-700"
                                                : changed
                                                ? "border-blue-300 bg-blue-50/50 text-blue-700"
                                                : "border-slate-200 text-slate-700 focus:border-[#075e59]"
                                            }`}
                                          />
                                        </div>

                                        <StatusBadge
                                          status={status}
                                        />

                                        {!editable && (
                                          <LockKeyhole
                                            size={12}
                                            className="text-slate-400"
                                          />
                                        )}
                                      </div>
                                    )}
                                  </td>
                                );
                              }
                            )}

                            <td className="px-4 py-4 text-center">
                              <p className="font-extrabold text-[#075e59]">
                                {formatNumber(
                                  summary.total
                                )}
                              </p>

                              <p className="text-[11px] text-slate-400">
                                /{" "}
                                {formatNumber(
                                  summary.maximum
                                )}
                              </p>
                            </td>

                            <td className="px-4 py-4 text-center text-sm font-bold text-slate-700">
                              {summary.percentage !==
                              null
                                ? `${summary.percentage}%`
                                : "—"}
                            </td>

                            <td className="px-4 py-4 text-center">
                              <StatusBadge
                                status={summary.status}
                              />
                            </td>

                            <td className="px-4 py-4 text-center">
                              <button
                                onClick={() =>
                                  saveStudent(student)
                                }
                                disabled={
                                  !rowDirty || busy
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#075e59] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#064b47] disabled:cursor-not-allowed disabled:opacity-30"
                              >
                                <Save size={14} />
                                Save
                              </button>
                            </td>
                          </tr>
                        );
                      }
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* SAVE ALL FOOTER */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/40 p-4">
              <div>
                <p className="text-sm font-bold text-[#075e59]">
                  {dirtyEntries.length
                    ? `${dirtyEntries.length} unsaved mark(s)`
                    : "All changes saved"}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Save All includes changes in every
                  subject in the selected examination.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  disabled={
                    !dirtyEntries.length || busy
                  }
                  onClick={() =>
                    guardChanges(() => {
                      setValues({
                        ...originalValues,
                      });

                      setSuccess(
                        "Unsaved changes discarded."
                      );
                    })
                  }
                  className={secondaryButton}
                >
                  Reset Changes
                </button>

                <button
                  onClick={() =>
                    requestSave(dirtyEntries)
                  }
                  disabled={
                    !dirtyEntries.length || busy
                  }
                  className={primaryButton}
                >
                  {saving ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={16} />
                  )}

                  Save All Changes
                </button>
              </div>
            </div>
          </section>

          {/* EXISTING SINGLE-SUBJECT CSV UPLOAD */}

          {viewMode === "individual" &&
            selectedAssessment?.publication_status ===
              "DRAFT" && (
              <section className={card}>
                <SectionHeading
                  icon={FileSpreadsheet}
                  title="Single Subject CSV Upload"
                  description="Upload marks using the existing CSV template."
                  action={
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (showCSV) {
                          setShowCSV(false);
                          resetCSV();
                        } else {
                          guardChanges(() =>
                            setShowCSV(true)
                          );
                        }
                      }}
                      className={secondaryButton}
                    >
                      {showCSV ? "Close" : "Open CSV Upload"}
                    </button>
                  }
                />

                {showCSV && (
                  <div className="space-y-4 p-4 sm:p-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200 p-4">
                        <h3 className="text-sm font-bold text-[#075e59]">
                          Download CSV Template
                        </h3>

                        <p className="mt-2 text-xs text-slate-500">
                          Includes eligible student
                          registration numbers.
                        </p>

                        <button
                          onClick={downloadCSVTemplate}
                          disabled={busy}
                          className={`${primaryButton} mt-4 w-full`}
                        >
                          <Download size={16} />
                          Download CSV
                        </button>
                      </div>

                      <div className="rounded-xl border border-slate-200 p-4">
                        <h3 className="text-sm font-bold text-[#075e59]">
                          Upload Completed CSV
                        </h3>

                        <p className="mt-2 text-xs text-slate-500">
                          CSV only · Maximum 2 MB
                        </p>

                        <input
                          ref={csvInputRef}
                          type="file"
                          accept=".csv,text/csv"
                          disabled={busy}
                          onChange={handleCSVFile}
                          className="mt-4 block w-full text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-[#075e59]/10 file:px-3 file:py-2 file:font-semibold file:text-[#075e59]"
                        />

                        {csvFile && (
                          <p className="mt-2 break-all text-xs text-slate-500">
                            {csvFile.name}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        onClick={previewCSV}
                        disabled={!csvText || busy}
                        className={primaryButton}
                      >
                        {csvBusy ? (
                          <Loader2
                            size={16}
                            className="animate-spin"
                          />
                        ) : (
                          <Upload size={16} />
                        )}

                        Validate & Preview
                      </button>
                    </div>

                    {csvPreview && (
                      <div className="overflow-hidden rounded-xl border border-slate-200">
                        <div className="border-b border-slate-100 p-4">
                          <h3 className="font-bold text-[#075e59]">
                            CSV Upload Preview
                          </h3>

                          <p className="mt-1 text-xs text-slate-500">
                            {csvPreview.rows.length} valid
                            rows ·{" "}
                            {csvPreview.errors.length} errors
                          </p>
                        </div>

                        {csvPreview.errors.length > 0 && (
                          <div className="m-4 space-y-1 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
                            {csvPreview.errors.map(
                              (item, index) => (
                                <p key={index}>{item}</p>
                              )
                            )}
                          </div>
                        )}

                        <div className="overflow-x-auto">
                          <table className="w-full min-w-max text-left text-sm">
                            <thead className="bg-[#f5f1e7]/60 text-xs text-[#075e59]">
                              <tr>
                                <th className="p-3">
                                  Registration
                                </th>
                                <th className="p-3">
                                  Student
                                </th>
                                <th className="p-3">
                                  Marks
                                </th>
                                <th className="p-3">
                                  Result
                                </th>
                              </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                              {csvPreview.rows.map(
                                (row) => (
                                  <tr
                                    key={
                                      row.registration_number
                                    }
                                  >
                                    <td className="p-3">
                                      {
                                        row.registration_number
                                      }
                                    </td>

                                    <td className="p-3">
                                      {row.student_name}
                                    </td>

                                    <td className="p-3 font-bold">
                                      {row.marks_obtained}
                                    </td>

                                    <td className="p-3">
                                      <StatusBadge
                                        status={
                                          row.result_status
                                        }
                                      />
                                    </td>
                                  </tr>
                                )
                              )}
                            </tbody>
                          </table>
                        </div>

                        <div className="flex justify-end border-t border-slate-100 p-4">
                          <button
                            disabled={
                              busy ||
                              !csvPreview.rows.length ||
                              Boolean(
                                csvPreview.errors.length
                              ) ||
                              Boolean(dirtyEntries.length)
                            }
                            onClick={() =>
                              setModal({
                                type: "csv",
                                title:
                                  "Confirm CSV marks upload",
                                description:
                                  "The validated marks will be saved as draft results.",
                                count:
                                  csvPreview.rows.length,
                              })
                            }
                            className={primaryButton}
                          >
                            <Save size={16} />
                            Confirm & Save Marks
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

          {/* INFORMATION */}

          <div className="flex items-start gap-3 rounded-xl border border-[#075e59]/10 bg-[#f5f1e7]/60 p-4 text-xs leading-5 text-slate-600">
            <Info
              size={18}
              className="mt-0.5 shrink-0 text-[#075e59]"
            />

            <div>
              <p className="font-bold text-[#075e59]">
                Examination Marks Information
              </p>

              <p className="mt-1">
                Only eligible enrolled students are
                displayed. Published marks cannot be
                modified. Use Excel Bulk Upload to record
                absent students using AB. Blank manual
                marks cannot be saved. Totals and
                percentages are based on the configured
                assessments displayed, not final semester
                results.
              </p>
            </div>
          </div>
        </>
      )}

      {/* CONFIRMATION MODAL */}

      <ConfirmationModal
        modal={modal}
        busy={saving}
        onClose={() => {
          if (!saving) setModal(null);
        }}
        onConfirm={confirmModal}
      />
    </div>
  );
}
