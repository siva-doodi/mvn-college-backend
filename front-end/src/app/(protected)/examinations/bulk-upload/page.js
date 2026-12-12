"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Download,
  Upload,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  CloudUpload,
  Search,
  Save,
  X,
  LockKeyhole,
  BookOpen,
  Users,
  Settings2,
  ClipboardList,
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

const emptyMaster = {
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

const initialFilters = {
  program_id: "",
  academic_session_id: "",
  regulation_id: "",
  year_number: "",
  semester_id: "",
  exam_type_id: "",
  subject_type: "ALL",
};

const initialMarks = {
  maximum_marks: "",
  minimum_pass_marks: "",
};

// ======================================================
// COMMON STYLES
// ======================================================

const card =
  "min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm";

const inputClass =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10 disabled:cursor-not-allowed disabled:bg-slate-100";

const primaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#075e59] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#054a46] disabled:cursor-not-allowed disabled:opacity-40";

const secondaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#075e59] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

const th =
  "whitespace-nowrap px-4 py-3 text-left text-xs font-bold text-[#075e59]";

const td = "px-4 py-3 text-sm text-slate-700";

const same = (a, b) => String(a) === String(b);

const normalize = (value) =>
  String(value || "").trim().toUpperCase();

// ======================================================
// API REQUEST
// ======================================================

async function request(path, options = {}) {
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
      ...(typeof options.body === "string"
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
    contentType.includes("spreadsheetml")
  ) {
    return response.blob();
  }

  const result = await response.json().catch(() => ({}));

  if (!response.ok || !result.success) {
    const error = new Error(
      result.message ||
        `Request failed (${response.status})`
    );

    error.details = result.data;

    throw error;
  }

  return result.data;
}

// ======================================================
// REUSABLE COMPONENTS
// ======================================================

function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder = "Select option",
  disabled = false,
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
        <option value="">{placeholder}</option>

        {options.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  description,
  children,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
      <div className="flex items-center gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#075e59]/10 text-[#075e59]">
          <Icon size={18} />
        </div>

        <div>
          <h2 className="text-sm font-bold text-[#075e59]">
            {title}
          </h2>

          {description && (
            <p className="mt-0.5 text-xs text-slate-500">
              {description}
            </p>
          )}
        </div>
      </div>

      {children}
    </div>
  );
}

function Status({ status }) {
  const styles = {
    DRAFT: "bg-blue-50 text-blue-700",
    PUBLISHED: "bg-emerald-50 text-emerald-700",
    NOT_CONFIGURED: "bg-amber-50 text-amber-700",
    NOT_EDITABLE: "bg-slate-100 text-slate-600",
    PASS: "bg-emerald-50 text-emerald-700",
    FAIL: "bg-red-50 text-red-700",
    ABSENT: "bg-amber-50 text-amber-700",
  };

  const labels = {
    DRAFT: "Draft",
    PUBLISHED: "Published",
    NOT_CONFIGURED: "Not Configured",
    NOT_EDITABLE: "Not Editable",
    PASS: "Pass",
    FAIL: "Fail",
    ABSENT: "Absent",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold ${
        styles[status] || styles.NOT_EDITABLE
      }`}
    >
      {status === "PUBLISHED" && (
        <LockKeyhole size={12} />
      )}

      {labels[status] || status}
    </span>
  );
}

function validAssessment(item) {
  return (
    item.publication_status === "DRAFT" &&
    item.maximum_marks !== null &&
    item.maximum_marks !== undefined &&
    item.maximum_marks !== "" &&
    item.minimum_pass_marks !== null &&
    item.minimum_pass_marks !== undefined &&
    item.minimum_pass_marks !== "" &&
    Number.isFinite(Number(item.maximum_marks)) &&
    Number.isFinite(Number(item.minimum_pass_marks)) &&
    Number(item.maximum_marks) > 0 &&
    Number(item.minimum_pass_marks) >= 0 &&
    Number(item.minimum_pass_marks) <=
      Number(item.maximum_marks)
  );
}

function matchesScope(item, filters) {
  return (
    same(item.program_id, filters.program_id) &&
    same(item.regulation_id, filters.regulation_id) &&
    same(
      item.academic_session_id,
      filters.academic_session_id
    ) &&
    same(item.semester_id, filters.semester_id) &&
    same(item.exam_type_id, filters.exam_type_id)
  );
}

function validateMarks(values) {
  const maximum = String(
    values.maximum_marks ?? ""
  ).trim();

  const minimum = String(
    values.minimum_pass_marks ?? ""
  ).trim();

  const decimalPattern = /^\d+(\.\d{1,2})?$/;

  if (
    !decimalPattern.test(maximum) ||
    !decimalPattern.test(minimum)
  ) {
    throw new Error(
      "Enter valid maximum and pass marks with up to two decimal places."
    );
  }

  const max = Number(maximum);
  const min = Number(minimum);

  if (max <= 0 || max > 999999.99) {
    throw new Error(
      "Maximum marks must be greater than zero and within the supported range."
    );
  }

  if (min < 0 || min > max) {
    throw new Error(
      "Pass marks must be between zero and maximum marks."
    );
  }

  return {
    maximum_marks: max,
    minimum_pass_marks: min,
  };
}

// ======================================================
// MAIN PAGE
// ======================================================

export default function BulkMarksUploadPage() {
  const [master, setMaster] = useState(emptyMaster);

  const [filters, setFilters] =
    useState(initialFilters);

  const [selectedIds, setSelectedIds] =
    useState([]);

  const [subjectMarks, setSubjectMarks] =
    useState({});

  const [commonMarks, setCommonMarks] =
    useState(initialMarks);

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);

  const [loading, setLoading] = useState(true);

  const [configuring, setConfiguring] =
    useState("");

  const [downloading, setDownloading] =
    useState(false);

  const [validating, setValidating] =
    useState(false);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");

  const [previewSearch, setPreviewSearch] =
    useState("");

  const [resultFilter, setResultFilter] =
    useState("ALL");

  const [dragging, setDragging] =
    useState(false);

  // State for custom confirmation modal
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Confirm",
    onConfirm: null,
  });

  const fileInputRef = useRef(null);

  const busy =
    loading ||
    Boolean(configuring) ||
    downloading ||
    validating ||
    saving;

  // ====================================================
  // MODAL HELPERS
  // ====================================================

  const showConfirm = (title, message, onConfirm, confirmText = "Confirm") => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      confirmText,
      onConfirm,
    });
  };

  const closeConfirm = () => {
    setConfirmModal((prev) => ({ ...prev, isOpen: false }));
  };

  // ====================================================
  // RESET EXCEL FILE AND PREVIEW
  // ====================================================

  const resetUpload = useCallback(() => {
    setFile(null);
    setPreview(null);
    setPreviewSearch("");
    setResultFilter("ALL");
    setDragging(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  // ====================================================
  // LOAD MASTER DATA
  // ====================================================

  const loadMaster = useCallback(
    async (initialize = false) => {
      setLoading(true);
      setError("");

      try {
        const data = await request(
          "/bulk-marks/excel/master-data"
        );

        const nextMaster = {
          ...emptyMaster,
          ...data,
        };

        setMaster(nextMaster);

        if (initialize) {
          const session =
            nextMaster.sessions.find(
              (item) =>
                Number(item.is_current) === 1
            ) || nextMaster.sessions[0];

          setFilters({
            ...initialFilters,
            academic_session_id: session
              ? String(session.id)
              : "",
          });

          setSelectedIds([]);
          setSubjectMarks({});
          setCommonMarks(initialMarks);
          setSearch("");
        }

        resetUpload();

        return nextMaster;
      } catch (err) {
        setError(err.message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [resetUpload]
  );

  useEffect(() => {
    loadMaster(true);
  }, [loadMaster]);

  // ====================================================
  // DYNAMIC ACADEMIC FILTERS
  // ====================================================

  const programRegulations = useMemo(() => {
    const mappings =
      master.programRegulations.filter(
        (item) =>
          same(item.program_id, filters.program_id) &&
          same(
            item.academic_session_id,
            filters.academic_session_id
          )
      );

    return master.regulations.filter(
      (regulation) =>
        mappings.some((item) =>
          same(item.regulation_id, regulation.id)
        )
    );
  }, [
    master.programRegulations,
    master.regulations,
    filters.program_id,
    filters.academic_session_id,
  ]);

  const availableYears = useMemo(() => {
    const years = master.semesters
      .filter((item) =>
        same(item.program_id, filters.program_id)
      )
      .map((item) => Number(item.year_number))
      .filter((year) => Number.isInteger(year) && year > 0);

    return [...new Set(years)].sort(
      (a, b) => a - b
    );
  }, [master.semesters, filters.program_id]);

  const availableSemesters = useMemo(() => {
    return master.semesters.filter(
      (item) =>
        same(item.program_id, filters.program_id) &&
        same(item.year_number, filters.year_number)
    );
  }, [
    master.semesters,
    filters.program_id,
    filters.year_number,
  ]);

  const academicReady = Boolean(
    filters.program_id &&
      filters.academic_session_id &&
      filters.regulation_id &&
      filters.year_number &&
      filters.semester_id &&
      filters.exam_type_id &&
      programRegulations.some((item) =>
        same(item.id, filters.regulation_id)
      ) &&
      availableSemesters.some((item) =>
        same(item.id, filters.semester_id)
      ) &&
      master.examTypes.some((item) =>
        same(item.id, filters.exam_type_id)
      )
  );

  // ====================================================
  // ELIGIBLE STUDENTS
  // ====================================================

  const eligibleStudents = useMemo(() => {
    if (!academicReady) return 0;

    const record = master.enrollments.find(
      (item) =>
        same(item.program_id, filters.program_id) &&
        same(
          item.academic_session_id,
          filters.academic_session_id
        ) &&
        same(item.regulation_id, filters.regulation_id) &&
        same(item.semester_id, filters.semester_id)
    );

    return Number(record?.total_students || 0);
  }, [master.enrollments, filters, academicReady]);

  // ====================================================
  // SUBJECT TYPES
  // ====================================================

  const subjectTypes = useMemo(() => {
    const configuredTypes = master.subjectTypes.map(
      (item) => normalize(item.type_name)
    );

    const existingTypes = master.subjects.map(
      (item) => normalize(item.subject_type)
    );

    return [
      ...new Set([
        ...configuredTypes,
        ...existingTypes,
      ]),
    ].filter(Boolean);
  }, [master.subjectTypes, master.subjects]);

  // ====================================================
  // SUBJECTS AND ASSESSMENTS
  // ====================================================

  const availableSubjects = useMemo(() => {
    if (!academicReady) return [];

    return master.subjects.filter(
      (subject) =>
        same(
          subject.semester_id,
          filters.semester_id
        ) &&
        (
          filters.subject_type === "ALL" ||
          normalize(subject.subject_type) ===
            filters.subject_type
        )
    );
  }, [
    master.subjects,
    filters.semester_id,
    filters.subject_type,
    academicReady,
  ]);

  const matchingAssessments = useMemo(() => {
    if (!academicReady) return [];

    return master.assessments.filter(
      (item) =>
        matchesScope(item, filters) &&
        availableSubjects.some((subject) =>
          same(subject.id, item.subject_id)
        )
    );
  }, [
    master.assessments,
    filters,
    availableSubjects,
    academicReady,
  ]);

  const subjectRows = useMemo(() => {
    return availableSubjects.flatMap((subject) => {
      const assessments =
        matchingAssessments.filter(
          (item) =>
            same(item.subject_id, subject.id)
        );

      if (!assessments.length) {
        return [
          {
            ...subject,
            subject_id: subject.id,
            assessment_id: null,
            publication_status: "NOT_CONFIGURED",
          },
        ];
      }

      return assessments.map((assessment) => ({
        ...subject,
        ...assessment,
        subject_id: subject.id,
        assessment_id: assessment.id,
      }));
    });
  }, [availableSubjects, matchingAssessments]);

  const unconfiguredSubjects = useMemo(() => {
    return subjectRows.filter(
      (item) =>
        item.publication_status === "NOT_CONFIGURED"
    );
  }, [subjectRows]);

  const draftAssessments = useMemo(() => {
    return matchingAssessments.filter(
      validAssessment
    );
  }, [matchingAssessments]);

  const selectedAssessments = useMemo(() => {
    return draftAssessments.filter((item) =>
      selectedIds.includes(String(item.id))
    );
  }, [draftAssessments, selectedIds]);

  const filteredSubjectRows = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return subjectRows.filter((item) =>
      [
        item.subject_name,
        item.subject_code,
        item.subject_type,
        item.assessment_name,
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [subjectRows, search]);

  // ====================================================
  // UPDATE ACADEMIC FILTERS
  // ====================================================

  function updateFilter(name, value) {
    if (busy) return;

    setFilters((previous) => {
      const next = {
        ...previous,
        [name]: value,
      };

      if (name === "program_id") {
        next.regulation_id = "";
        next.year_number = "";
        next.semester_id = "";
        next.subject_type = "ALL";
      }

      if (name === "academic_session_id") {
        next.regulation_id = "";
      }

      if (name === "year_number") {
        next.semester_id = "";
      }

      if (name === "semester_id") {
        next.subject_type = "ALL";
      }

      // Automatically select regulation when only
      // one valid mapping is available.

      if (
        name === "program_id" ||
        name === "academic_session_id"
      ) {
        const mappings =
          master.programRegulations.filter(
            (item) =>
              same(item.program_id, next.program_id) &&
              same(
                item.academic_session_id,
                next.academic_session_id
              )
          );

        const ids = [
          ...new Set(
            mappings.map((item) =>
              String(item.regulation_id)
            )
          ),
        ].filter((id) =>
          master.regulations.some(
            (item) => same(item.id, id)
          )
        );

        if (ids.length === 1) {
          next.regulation_id = ids[0];
        }
      }

      return next;
    });

    setSelectedIds([]);
    setSubjectMarks({});
    setCommonMarks(initialMarks);
    setSearch("");
    setError("");
    setSuccess("");
    resetUpload();
  }

  // ====================================================
  // INLINE MARKS CONFIGURATION
  // ====================================================

  function updateSubjectMarks(
    subjectId,
    field,
    value
  ) {
    if (busy) return;

    setSubjectMarks((previous) => ({
      ...previous,
      [subjectId]: {
        ...initialMarks,
        ...previous[subjectId],
        [field]: value,
      },
    }));
  }

  // ====================================================
  // CREATE MISSING ASSESSMENTS
  // ====================================================

  async function configureSubjects(
    subjects,
    useCommonMarks = false
  ) {
    if (
      busy ||
      !academicReady ||
      !subjects.length
    ) {
      return;
    }

    setError("");
    setSuccess("");

    let assessments;

    try {
      if (subjects.length > 200) {
        throw new Error(
          "Configure a maximum of 200 subjects at a time."
        );
      }

      assessments = subjects.map((subject) => {
        const values = useCommonMarks
          ? commonMarks
          : subjectMarks[subject.subject_id] ||
            initialMarks;

        let marks;

        try {
          marks = validateMarks(values);
        } catch (err) {
          throw new Error(
            `${subject.subject_name}: ${err.message}`
          );
        }

        return {
          subject_id: Number(subject.subject_id),
          ...marks,
        };
      });
    } catch (err) {
      setError(err.message);
      return;
    }

    setConfiguring(
      useCommonMarks
        ? "ALL"
        : String(subjects[0].subject_id)
    );

    try {
      const result = await request(
        "/assessments/bulk",
        {
          method: "POST",
          body: JSON.stringify({
            program_id: Number(filters.program_id),
            regulation_id: Number(
              filters.regulation_id
            ),
            academic_session_id: Number(
              filters.academic_session_id
            ),
            semester_id: Number(
              filters.semester_id
            ),
            exam_type_id: Number(
              filters.exam_type_id
            ),
            assessments,
          }),
        }
      );

      // Reload database records without resetting
      // the selected academic filters.

      const refreshed = await loadMaster(false);

      if (!refreshed) {
        setSuccess(
          "Assessment request completed. Refresh to verify the saved configuration."
        );

        return;
      }

      const targetSubjectIds = new Set(
        subjects.map((item) =>
          String(item.subject_id)
        )
      );

      // Automatically select newly configured
      // draft assessments.

      const configuredDrafts =
        refreshed.assessments.filter(
          (item) =>
            matchesScope(item, filters) &&
            targetSubjectIds.has(
              String(item.subject_id)
            ) &&
            validAssessment(item)
        );

      setSelectedIds((previous) => {
        const grouped = new Map();

        refreshed.assessments
          .filter(
            (item) =>
              matchesScope(item, filters) &&
              validAssessment(item) &&
              previous.includes(String(item.id))
          )
          .forEach((item) => {
            grouped.set(
              String(item.subject_id),
              String(item.id)
            );
          });

        configuredDrafts.forEach((item) => {
          grouped.set(
            String(item.subject_id),
            String(item.id)
          );
        });

        return [...grouped.values()].slice(0, 100);
      });

      setSubjectMarks((previous) => {
        const next = { ...previous };

        configuredDrafts.forEach((item) => {
          delete next[item.subject_id];
        });

        return next;
      });

      if (useCommonMarks) {
        setCommonMarks(initialMarks);
      }

      setSuccess(
        `${result?.total_created ?? 0} assessment(s) created, ` +
          `${result?.total_skipped ?? 0} skipped. ` +
          `${configuredDrafts.length} matching draft assessment(s) available.`
      );
    } catch (err) {
      setError(
        err.message ||
          "Unable to configure assessment."
      );
    } finally {
      setConfiguring("");
    }
  }

  // ====================================================
  // SELECT ASSESSMENTS
  // ====================================================

  function toggleAssessment(assessment) {
    if (busy || !validAssessment(assessment)) {
      return;
    }

    const id = String(assessment.id);

    if (selectedIds.includes(id)) {
      setSelectedIds((previous) =>
        previous.filter((item) => item !== id)
      );
    } else {
      const otherIds = draftAssessments
        .filter((item) =>
          same(
            item.subject_id,
            assessment.subject_id
          )
        )
        .map((item) => String(item.id));

      const next = [
        ...selectedIds.filter(
          (item) => !otherIds.includes(item)
        ),
        id,
      ];

      if (next.length > 100) {
        setError(
          "Select a maximum of 100 assessments per Excel upload."
        );

        return;
      }

      setSelectedIds(next);
    }

    setError("");
    setSuccess("");
    resetUpload();
  }

  function selectAllAssessments() {
    if (busy) return;

    const grouped = new Map();

    for (const item of draftAssessments) {
      const key = String(item.subject_id);

      if (grouped.has(key)) {
        setError(
          "Multiple assessments exist for a subject. Select one assessment per subject manually."
        );

        return;
      }

      grouped.set(key, String(item.id));
    }

    if (grouped.size > 100) {
      setError(
        "Select a maximum of 100 assessments per upload."
      );

      return;
    }

    setSelectedIds([...grouped.values()]);
    setError("");
    setSuccess("");
    resetUpload();
  }

  function clearSelection() {
    if (busy) return;

    setSelectedIds([]);
    setError("");
    setSuccess("");
    resetUpload();
  }

  const canUpload =
    academicReady &&
    eligibleStudents > 0 &&
    selectedAssessments.length > 0 &&
    selectedAssessments.length <= 100;

  // ====================================================
  // DOWNLOAD EXCEL TEMPLATE
  // ====================================================

  async function downloadTemplate() {
    if (!canUpload || busy) return;

    setDownloading(true);
    setError("");
    setSuccess("");

    try {
      const ids = selectedAssessments
        .map((item) => item.id)
        .join(",");

      const blob = await request(
        `/bulk-marks/excel/template?assessment_ids=${encodeURIComponent(
          ids
        )}`
      );

      const program = master.programs.find(
        (item) =>
          same(item.id, filters.program_id)
      );

      const semester = master.semesters.find(
        (item) =>
          same(item.id, filters.semester_id)
      );

      const exam = master.examTypes.find(
        (item) =>
          same(item.id, filters.exam_type_id)
      );

      const filename = (
        `${program?.program_code || "MVN"}_` +
        `Year${filters.year_number}_` +
        `Sem${semester?.semester_number || ""}_` +
        `${exam?.exam_code || "EXAM"}_Marks.xlsx`
      ).replace(/[^a-zA-Z0-9_.-]/g, "_");

      const url = URL.createObjectURL(blob);

      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download = filename;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      setTimeout(
        () => URL.revokeObjectURL(url),
        1000
      );

      setSuccess(
        "Excel template downloaded successfully."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading(false);
    }
  }

  // ====================================================
  // FILE SELECTION
  // ====================================================

  function chooseFile(selectedFile) {
    if (busy || !canUpload) return;

    resetUpload();
    setError("");
    setSuccess("");

    if (!selectedFile) return;

    if (
      !selectedFile.name
        .toLowerCase()
        .endsWith(".xlsx")
    ) {
      setError(
        "Please select a valid .xlsx Excel file."
      );

      return;
    }

    if (
      selectedFile.size > 5 * 1024 * 1024
    ) {
      setError(
        "Excel file must not exceed 5 MB."
      );

      return;
    }

    setFile(selectedFile);
  }

  function createFormData() {
    const formData = new FormData();

    formData.append("file", file);

    formData.append(
      "assessment_ids",
      selectedAssessments
        .map((item) => item.id)
        .join(",")
    );

    return formData;
  }

  // ====================================================
  // VALIDATE EXCEL
  // ====================================================

  async function previewUpload() {
    if (!file || !canUpload || busy) return;

    setValidating(true);
    setError("");
    setSuccess("");
    setPreview(null);
    setPreviewSearch("");
    setResultFilter("ALL");

    try {
      const data = await request(
        "/bulk-marks/excel/preview",
        {
          method: "POST",
          body: createFormData(),
        }
      );

      setPreview(data);

      if (data.errors?.length) {
        setError(
          "Correct the validation errors before saving."
        );
      } else {
        setSuccess(
          `${data.summary?.valid_entries ?? 0} marks validated successfully.`
        );
      }
    } catch (err) {
      setError(err.message);

      if (err.details) {
        setPreview(err.details);
      }
    } finally {
      setValidating(false);
    }
  }

  // ====================================================
  // SAVE VALIDATED MARKS
  // ====================================================

  function saveMarks() {
    if (
      !file ||
      !canUpload ||
      !preview?.rows?.length ||
      preview?.errors?.length ||
      busy
    ) {
      return;
    }

    showConfirm(
      "Confirm Marks Submission",
      `Save ${preview.rows.length} marks?\n\nExisting draft marks included in this file will be updated. Blank cells will not change existing marks. Published assessments cannot be modified.`,
      executeSaveMarks,
      "Save Marks"
    );
  }

  async function executeSaveMarks() {
    closeConfirm();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const data = await request(
        "/bulk-marks/excel/import",
        {
          method: "POST",
          body: createFormData(),
        }
      );

      resetUpload();

      setSuccess(
        `${data.saved} marks saved successfully.`
      );
    } catch (err) {
      setError(err.message);
      setPreview(err.details || null);
    } finally {
      setSaving(false);
    }
  }

  // ====================================================
  // PREVIEW FILTERS
  // ====================================================

  const previewRows = useMemo(() => {
    const keyword =
      previewSearch.trim().toLowerCase();

    return (preview?.rows || []).filter(
      (row) => {
        const matchesSearch = [
          row.registration_number,
          row.roll_number,
          row.student_name,
          row.subject_name,
          row.subject_code,
        ]
          .join(" ")
          .toLowerCase()
          .includes(keyword);

        const matchesStatus =
          resultFilter === "ALL" ||
          row.result_status === resultFilter;

        return matchesSearch && matchesStatus;
      }
    );
  }, [preview, previewSearch, resultFilter]);

  // ====================================================
  // PAGE UI
  // ====================================================

  return (
    <div className="min-w-0 space-y-4 pb-8">

      {/* COMPACT PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#075e59]">
            Bulk Marks Upload
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Configure subjects, download Excel and upload student marks.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setSuccess("");
            loadMaster(false);
          }}
          className={secondaryButton}
        >
          <RefreshCw
            size={15}
            className={
              loading ? "animate-spin" : ""
            }
          />
          Refresh
        </button>
      </div>

      {/* ALERT MESSAGES */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle
            size={18}
            className="shrink-0"
          />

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
          className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          <CheckCircle2
            size={18}
            className="shrink-0"
          />

          <span className="flex-1">
            {success}
          </span>

          <button
            type="button"
            aria-label="Dismiss success"
            onClick={() => setSuccess("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* ACADEMIC SELECTION */}

      <section className={card}>
        <SectionHeader
          icon={Settings2}
          title="1. Select Examination"
          description="Choose the academic year and examination."
        />

        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">

          <SelectField
            label="Academic Session"
            value={filters.academic_session_id}
            onChange={(value) =>
              updateFilter(
                "academic_session_id",
                value
              )
            }
            options={master.sessions.map(
              (item) => ({
                value: String(item.id),
                label: item.session_name,
              })
            )}
            placeholder="Select session"
            disabled={busy}
          />

          <SelectField
            label="Degree Program"
            value={filters.program_id}
            onChange={(value) =>
              updateFilter("program_id", value)
            }
            options={master.programs.map(
              (item) => ({
                value: String(item.id),
                label: item.program_name,
              })
            )}
            placeholder="Select program"
            disabled={busy}
          />

          <SelectField
            label="Academic Regulation"
            value={filters.regulation_id}
            onChange={(value) =>
              updateFilter(
                "regulation_id",
                value
              )
            }
            options={programRegulations.map(
              (item) => ({
                value: String(item.id),
                label:
                  `${item.regulation_code} - ` +
                  item.regulation_name,
              })
            )}
            placeholder="Select regulation"
            disabled={
              busy ||
              !filters.program_id ||
              !filters.academic_session_id
            }
          />

          <SelectField
            label="Student Year"
            value={filters.year_number}
            onChange={(value) =>
              updateFilter("year_number", value)
            }
            options={availableYears.map(
              (year) => ({
                value: String(year),
                label:
                  [
                    "First Year",
                    "Second Year",
                    "Third Year",
                    "Fourth Year",
                    "Fifth Year",
                  ][year - 1] || `Year ${year}`,
              })
            )}
            placeholder="Select year"
            disabled={
              busy || !filters.program_id
            }
          />

          <SelectField
            label="Semester"
            value={filters.semester_id}
            onChange={(value) =>
              updateFilter("semester_id", value)
            }
            options={availableSemesters.map(
              (item) => ({
                value: String(item.id),
                label:
                  item.semester_name ||
                  `Semester ${item.semester_number}`,
              })
            )}
            placeholder="Select semester"
            disabled={
              busy || !filters.year_number
            }
          />

          <SelectField
            label="Examination Type"
            value={filters.exam_type_id}
            onChange={(value) =>
              updateFilter("exam_type_id", value)
            }
            options={master.examTypes.map(
              (item) => ({
                value: String(item.id),
                label: item.exam_name,
              })
            )}
            placeholder="Select examination"
            disabled={busy}
          />

        </div>

        {!loading &&
          filters.program_id &&
          filters.academic_session_id &&
          programRegulations.length === 0 && (
            <div className="mx-4 mb-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
              <AlertCircle
                size={16}
                className="shrink-0"
              />

              <div>
                No regulation is assigned to this
                program and session.

                <a
                  href="/academics/regulations"
                  className="ml-1 font-bold underline"
                >
                  Assign Regulation
                </a>
              </div>
            </div>
          )}

        {academicReady && (
          <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 border-t border-slate-100 bg-slate-50/60 sm:grid-cols-4 sm:divide-y-0">

            {[
              {
                label: "Eligible Students",
                value: eligibleStudents,
              },
              {
                label: "Subjects & Labs",
                value: availableSubjects.length,
              },
              {
                label: "Selected",
                value: selectedAssessments.length,
              },
              {
                label: "Expected Entries",
                value:
                  eligibleStudents *
                  selectedAssessments.length,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="px-4 py-3"
              >
                <p className="text-xs text-slate-500">
                  {item.label}
                </p>

                <p className="mt-1 text-xl font-bold text-[#075e59]">
                  {item.value}
                </p>
              </div>
            ))}

          </div>
        )}

      </section>

      {/* NO STUDENT ENROLLMENT WARNING */}

      {academicReady &&
        eligibleStudents === 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3">

            <Users
              size={20}
              className="shrink-0 text-amber-700"
            />

            <div>
              <p className="text-sm font-semibold text-amber-800">
                No eligible students found
              </p>

              <p className="mt-1 text-xs text-amber-700">
                You can configure assessments now.
                Enroll students in the selected
                program, regulation, session and
                semester to enable Excel upload.
              </p>

              <a
                href="/academics/enrollment"
                className="mt-2 inline-block text-xs font-bold text-amber-800 underline"
              >
                Open Student Enrollment
              </a>
            </div>

          </div>
        )}

      {/* SUBJECT CONFIGURATION */}

      <section className={card}>

        <SectionHeader
          icon={BookOpen}
          title="2. Configure & Select Subjects"
          description="Set maximum and pass marks directly below."
        >
          <div className="flex flex-wrap gap-2">

            <button
              type="button"
              onClick={selectAllAssessments}
              disabled={
                busy ||
                !draftAssessments.length
              }
              className={secondaryButton}
            >
              <CheckCircle2 size={15} />
              Select All
            </button>

            <button
              type="button"
              onClick={clearSelection}
              disabled={
                busy ||
                !selectedAssessments.length
              }
              className={secondaryButton}
            >
              Clear
            </button>

          </div>
        </SectionHeader>

        {academicReady && (
          <div className="flex flex-wrap gap-3 border-b border-slate-100 p-3">

            <div className="relative min-w-[180px] flex-1">

              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search subject or code..."
                className={`${inputClass} pl-9`}
              />

            </div>

            <select
              aria-label="Subject type"
              value={filters.subject_type}
              onChange={(event) =>
                updateFilter(
                  "subject_type",
                  event.target.value
                )
              }
              disabled={busy}
              className={`${inputClass} sm:w-48`}
            >
              <option value="ALL">
                All Subjects & Labs
              </option>

              {subjectTypes.map((type) => (
                <option
                  key={type}
                  value={type}
                >
                  {type}
                </option>
              ))}
            </select>

          </div>
        )}

        {/* COMMON MARKS CONFIGURATION */}

        {academicReady &&
          unconfiguredSubjects.length > 1 && (
            <div className="border-b border-slate-100 bg-[#f5f1e7]/40 p-4">

              <div className="mb-3">
                <h3 className="text-sm font-bold text-[#075e59]">
                  Configure All Missing Subjects
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  {unconfiguredSubjects.length} subjects
                  require configuration. Use this only
                  when they have the same maximum and
                  pass marks.
                </p>
              </div>

              <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-3">

                <label>
                  <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                    Maximum Marks
                  </span>

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    max="999999.99"
                    value={commonMarks.maximum_marks}
                    disabled={busy}
                    onChange={(event) =>
                      setCommonMarks((previous) => ({
                        ...previous,
                        maximum_marks:
                          event.target.value,
                      }))
                    }
                    placeholder="Maximum marks"
                    className={inputClass}
                  />
                </label>

                <label>
                  <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                    Pass Marks
                  </span>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={
                      commonMarks.minimum_pass_marks
                    }
                    disabled={busy}
                    onChange={(event) =>
                      setCommonMarks((previous) => ({
                        ...previous,
                        minimum_pass_marks:
                          event.target.value,
                      }))
                    }
                    placeholder="Pass marks"
                    className={inputClass}
                  />
                </label>

                <button
                  type="button"
                  disabled={
                    busy ||
                    commonMarks.maximum_marks === "" ||
                    commonMarks.minimum_pass_marks === ""
                  }
                  onClick={() => {
                    showConfirm(
                      "Configure Missing Subjects",
                      `Apply the same marks to all ${unconfiguredSubjects.length} unconfigured subjects in the selected subject type?`,
                      () => {
                        configureSubjects(
                          unconfiguredSubjects,
                          true
                        );
                        closeConfirm();
                      },
                      "Apply to All"
                    );
                  }}
                  className={primaryButton}
                >
                  {configuring === "ALL" ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={16} />
                  )}

                  Configure All Missing
                </button>

              </div>

            </div>
          )}

        {/* SUBJECT TABLE */}

        {loading ? (
          <div className="grid place-items-center p-10">
            <Loader2
              size={25}
              className="animate-spin text-[#075e59]"
            />
          </div>
        ) : !academicReady ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Select the academic details to view
            subjects and labs.
          </div>
        ) : !filteredSubjectRows.length ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No matching subjects found.
          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[780px] text-left">

              <thead className="bg-[#f5f1e7]/70">
                <tr>
                  <th className={th}>Select</th>
                  <th className={th}>Subject</th>
                  <th className={th}>Type</th>
                  <th className={th}>Maximum</th>
                  <th className={th}>Pass</th>
                  <th className={th}>Status</th>
                  <th className={th}>Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {filteredSubjectRows.map((item) => {
                  const unconfigured =
                    item.publication_status ===
                    "NOT_CONFIGURED";

                  const draft =
                    draftAssessments.find(
                      (assessment) =>
                        same(
                          assessment.id,
                          item.assessment_id
                        )
                    );

                  const checked = Boolean(
                    draft &&
                    selectedIds.includes(
                      String(draft.id)
                    )
                  );

                  const values =
                    subjectMarks[item.subject_id] ||
                    initialMarks;

                  return (
                    <tr
                      key={
                        item.assessment_id
                          ? `assessment-${item.assessment_id}`
                          : `subject-${item.subject_id}`
                      }
                      className={
                        checked
                          ? "bg-[#075e59]/5"
                          : "hover:bg-slate-50/70"
                      }
                    >

                      <td className={td}>
                        <input
                          type="checkbox"
                          aria-label={`Select ${item.subject_name}`}
                          checked={checked}
                          disabled={busy || !draft}
                          onChange={() =>
                            draft &&
                            toggleAssessment(draft)
                          }
                          className="h-4 w-4 cursor-pointer accent-[#075e59] disabled:cursor-not-allowed"
                        />
                      </td>

                      <td className={td}>
                        <p className="font-semibold text-slate-800">
                          {item.subject_name}
                        </p>

                        <p className="mt-0.5 text-xs text-slate-400">
                          {item.subject_code}
                        </p>
                      </td>

                      <td className={td}>
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                          {item.subject_type}
                        </span>
                      </td>

                      <td className={td}>
                        {unconfigured ? (
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            max="999999.99"
                            aria-label={`${item.subject_name} maximum marks`}
                            value={
                              values.maximum_marks
                            }
                            disabled={busy}
                            onChange={(event) =>
                              updateSubjectMarks(
                                item.subject_id,
                                "maximum_marks",
                                event.target.value
                              )
                            }
                            placeholder="Max"
                            className={`${inputClass} w-24`}
                          />
                        ) : (
                          <span className="font-semibold">
                            {item.maximum_marks ?? "—"}
                          </span>
                        )}
                      </td>

                      <td className={td}>
                        {unconfigured ? (
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            aria-label={`${item.subject_name} pass marks`}
                            value={
                              values.minimum_pass_marks
                            }
                            disabled={busy}
                            onChange={(event) =>
                              updateSubjectMarks(
                                item.subject_id,
                                "minimum_pass_marks",
                                event.target.value
                              )
                            }
                            placeholder="Pass"
                            className={`${inputClass} w-24`}
                          />
                        ) : (
                          item.minimum_pass_marks ?? "—"
                        )}
                      </td>

                      <td className={td}>
                        <Status
                          status={
                            item.publication_status ===
                              "DRAFT" && !draft
                              ? "NOT_EDITABLE"
                              : item.publication_status
                          }
                        />
                      </td>

                      <td className={td}>

                        {unconfigured ? (
                          <button
                            type="button"
                            disabled={
                              busy ||
                              values.maximum_marks === "" ||
                              values.minimum_pass_marks === ""
                            }
                            onClick={() =>
                              configureSubjects([item])
                            }
                            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#075e59] px-3 py-2 text-xs font-semibold text-white hover:bg-[#054a46] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {configuring ===
                            String(item.subject_id) ? (
                              <Loader2
                                size={14}
                                className="animate-spin"
                              />
                            ) : (
                              <Save size={14} />
                            )}

                            Save & Select
                          </button>
                        ) : draft ? (
                          <span className="text-xs font-semibold text-emerald-700">
                            {checked
                              ? "Selected"
                              : "Ready"}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Locked
                          </span>
                        )}

                      </td>

                    </tr>
                  );
                })}

              </tbody>

            </table>

          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">

          <p className="text-xs font-semibold text-[#075e59]">
            {selectedAssessments.length} subjects selected
          </p>

          <p className="text-xs text-slate-500">
            Published assessments cannot be modified.
          </p>

        </div>

      </section>

      {/* EXCEL UPLOAD SECTION */}

      <section className={card}>

        <SectionHeader
          icon={FileSpreadsheet}
          title="3. Upload Student Marks"
          description="Download the template, fill marks and upload."
        />

        {!canUpload && (
          <div className="mx-4 mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">

            {!academicReady
              ? "Complete the academic selection first."
              : eligibleStudents === 0
              ? "Enroll eligible students to enable Excel download and upload."
              : selectedAssessments.length === 0
              ? "Configure and select at least one subject to enable Excel download and upload."
              : "Select a maximum of 100 assessments."}

          </div>
        )}

        <div className="grid gap-4 p-4 lg:grid-cols-2">

          {/* DOWNLOAD TEMPLATE */}

          <div className="flex flex-col rounded-xl border border-slate-200 p-4">

            <div className="flex items-center gap-3">

              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#075e59]/10 text-[#075e59]">
                <Download size={20} />
              </div>

              <div>
                <h3 className="text-sm font-bold text-[#075e59]">
                  Download Excel Template
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Automatically includes enrolled students.
                </p>
              </div>

            </div>

            <div className="my-4 space-y-2 text-xs text-slate-600">

              {[
                `${eligibleStudents} eligible students`,
                `${selectedAssessments.length} selected subjects`,
                "Registration and roll numbers included",
                "Existing draft marks included",
              ].map((item) => (
                <p
                  key={item}
                  className="flex items-center gap-2"
                >
                  <CheckCircle2
                    size={14}
                    className="text-emerald-600"
                  />
                  {item}
                </p>
              ))}

            </div>

            <button
              type="button"
              onClick={downloadTemplate}
              disabled={!canUpload || busy}
              className={`${primaryButton} mt-auto w-full`}
            >
              {downloading ? (
                <Loader2
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <Download size={17} />
              )}

              {downloading
                ? "Generating..."
                : "Download Excel Template"}
            </button>

          </div>

          {/* UPLOAD COMPLETED EXCEL */}

          <div className="rounded-xl border border-slate-200 p-4">

            <h3 className="text-sm font-bold text-[#075e59]">
              Upload Completed Excel
            </h3>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx"
              className="hidden"
              disabled={!canUpload || busy}
              onChange={(event) =>
                chooseFile(event.target.files?.[0])
              }
            />

            <button
              type="button"
              disabled={!canUpload || busy}
              onClick={() =>
                fileInputRef.current?.click()
              }
              onDragOver={(event) => {
                event.preventDefault();

                if (canUpload && !busy) {
                  setDragging(true);
                }
              }}
              onDragLeave={() =>
                setDragging(false)
              }
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);

                chooseFile(
                  event.dataTransfer.files?.[0]
                );
              }}
              className={`mt-3 flex min-h-[110px] w-full flex-col items-center justify-center rounded-lg border-2 border-dashed p-3 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                dragging
                  ? "border-[#075e59] bg-emerald-50"
                  : "border-[#075e59]/25 bg-slate-50 hover:bg-emerald-50/40"
              }`}
            >

              <CloudUpload
                size={28}
                className="text-[#075e59]"
              />

              <p className="mt-2 text-xs font-semibold text-[#075e59]">
                Click or drag Excel file here
              </p>

              <p className="mt-1 text-xs text-slate-400">
                .xlsx only · Maximum 5 MB
              </p>

            </button>

            {file && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 p-3">

                <FileSpreadsheet
                  size={19}
                  className="shrink-0 text-emerald-700"
                />

                <div className="min-w-0 flex-1">

                  <p className="truncate text-xs font-semibold text-emerald-800">
                    {file.name}
                  </p>

                  <p className="mt-1 text-xs text-emerald-600">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>

                </div>

                <button
                  type="button"
                  disabled={busy}
                  aria-label="Remove Excel file"
                  onClick={() => {
                    resetUpload();
                    setError("");
                    setSuccess("");
                  }}
                >
                  <X
                    size={16}
                    className="text-emerald-700"
                  />
                </button>

              </div>
            )}

            <button
              type="button"
              onClick={previewUpload}
              disabled={
                !file || !canUpload || busy
              }
              className={`${primaryButton} mt-3 w-full`}
            >
              {validating ? (
                <Loader2
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <Upload size={17} />
              )}

              {validating
                ? "Validating..."
                : "Validate & Preview"}
            </button>

          </div>

        </div>

        <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-3 text-xs leading-relaxed text-slate-500">
          <strong>Instructions:</strong> Enter numeric
          marks or AB for absent students. Blank cells
          are skipped. Do not modify registration
          numbers, worksheet names or column headings.
        </div>

      </section>

      {/* VALIDATION PREVIEW */}

      {preview && (
        <section className={card}>

          <SectionHeader
            icon={ClipboardList}
            title="4. Review & Save Marks"
            description="Verify the uploaded marks before saving."
          />

          {/* PREVIEW STATISTICS */}

          <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 border-b border-slate-100 bg-slate-50/60 sm:grid-cols-3 xl:grid-cols-6">

            {[
              {
                label: "Valid Marks",
                value:
                  preview.summary?.valid_entries || 0,
                color: "text-[#075e59]",
              },
              {
                label: "Passed",
                value:
                  preview.summary?.passed || 0,
                color: "text-emerald-700",
              },
              {
                label: "Failed",
                value:
                  preview.summary?.failed || 0,
                color: "text-red-600",
              },
              {
                label: "Absent",
                value:
                  preview.summary?.absent || 0,
                color: "text-amber-700",
              },
              {
                label: "Skipped",
                value:
                  preview.summary?.skipped_entries || 0,
                color: "text-slate-600",
              },
              {
                label: "Errors",
                value:
                  preview.errors?.length || 0,
                color: "text-red-600",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="px-4 py-3"
              >

                <p className="text-xs text-slate-500">
                  {item.label}
                </p>

                <p className={`mt-1 text-xl font-bold ${item.color}`}>
                  {item.value}
                </p>

              </div>
            ))}

          </div>

          {/* VALIDATION ERRORS */}

          {preview.errors?.length > 0 && (
            <div className="m-4 rounded-lg border border-red-200 bg-red-50 p-3">

              <h3 className="flex items-center gap-2 text-sm font-bold text-red-700">
                <AlertCircle size={17} />
                Validation Errors
              </h3>

              <div className="mt-3 max-h-52 space-y-2 overflow-y-auto text-xs text-red-700">

                {preview.errors.map(
                  (item, index) => (
                    <p key={index}>
                      {index + 1}.{" "}
                      {typeof item === "string"
                        ? item
                        : item.message ||
                          JSON.stringify(item)}
                    </p>
                  )
                )}

              </div>

              <p className="mt-3 text-xs font-semibold text-red-700">
                Correct the Excel file and upload again.
                No marks have been saved.
              </p>

            </div>
          )}

          {/* SEARCH PREVIEW */}

          <div className="flex flex-wrap gap-3 border-b border-slate-100 p-3">

            <div className="relative min-w-[180px] flex-1">

              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={previewSearch}
                onChange={(event) =>
                  setPreviewSearch(
                    event.target.value
                  )
                }
                placeholder="Search student or subject..."
                className={`${inputClass} pl-9`}
              />

            </div>

            <select
              aria-label="Result status"
              value={resultFilter}
              onChange={(event) =>
                setResultFilter(event.target.value)
              }
              className={`${inputClass} sm:w-40`}
            >
              <option value="ALL">
                All Results
              </option>
              <option value="PASS">Passed</option>
              <option value="FAIL">Failed</option>
              <option value="ABSENT">Absent</option>
            </select>

          </div>

          {/* PREVIEW TABLE */}

          <div className="max-h-[500px] overflow-auto">

            <table className="w-full min-w-[780px] text-left">

              <thead className="sticky top-0 z-10 bg-[#f5f1e7]">
                <tr>
                  <th className={th}>Roll Number</th>
                  <th className={th}>Student</th>
                  <th className={th}>Subject</th>
                  <th className={th}>Marks</th>
                  <th className={th}>Maximum</th>
                  <th className={th}>Pass</th>
                  <th className={th}>Result</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {previewRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-8 text-center text-sm text-slate-500"
                    >
                      No matching marks found.
                    </td>
                  </tr>
                ) : (
                  previewRows.map((row) => (
                    <tr
                      key={`${row.student_id}-${row.assessment_id}`}
                      className="hover:bg-slate-50"
                    >

                      <td className={td}>
                        {row.roll_number}
                      </td>

                      <td className={td}>

                        <p className="font-semibold text-slate-800">
                          {row.student_name}
                        </p>

                        <p className="text-xs text-slate-400">
                          {row.registration_number}
                        </p>

                      </td>

                      <td className={td}>

                        <p className="font-medium">
                          {row.subject_name}
                        </p>

                        <p className="text-xs text-slate-400">
                          {row.subject_code}
                        </p>

                      </td>

                      <td className={`${td} font-bold text-[#075e59]`}>
                        {row.result_status === "ABSENT"
                          ? "AB"
                          : row.marks_obtained}
                      </td>

                      <td className={td}>
                        {row.maximum_marks}
                      </td>

                      <td className={td}>
                        {row.minimum_pass_marks}
                      </td>

                      <td className={td}>
                        <Status
                          status={row.result_status}
                        />
                      </td>

                    </tr>
                  ))
                )}

              </tbody>

            </table>

          </div>

          {/* SAVE MARKS */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4">

            <div>

              <p className="text-sm font-semibold text-[#075e59]">
                {preview.rows?.length || 0} marks ready
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Marks will be saved as draft results.
              </p>

            </div>

            <button
              type="button"
              onClick={saveMarks}
              disabled={
                busy ||
                !file ||
                !canUpload ||
                !preview.rows?.length ||
                Boolean(preview.errors?.length)
              }
              className={primaryButton}
            >

              {saving ? (
                <Loader2
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <Save size={17} />
              )}

              {saving
                ? "Saving Marks..."
                : "Confirm & Save All Marks"}

            </button>

          </div>

        </section>
      )}

      {/* CUSTOM PROFESSIONAL CONFIRMATION MODAL */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-200 rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-600">
                <AlertCircle size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-slate-900">
                  {confirmModal.title}
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {confirmModal.message}
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeConfirm}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="rounded-lg bg-[#075e59] px-4 py-2 text-sm font-semibold text-white hover:bg-[#054a46] transition-colors"
              >
                {confirmModal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}