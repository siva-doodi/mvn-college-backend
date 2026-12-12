"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ClipboardList,
  Plus,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  Users,
  BookOpen,
  Layers,
  Search,
  LockKeyhole,
  CheckSquare,
  Square,
  Settings2,
  GraduationCap,
  FileSpreadsheet,
  ArrowRight,
} from "lucide-react";

import Link from "next/link";

// ======================================================
// API CONFIGURATION
// ======================================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
)
  .replace(/\/$/, "")
  .replace(/\/api$/, "");

const API = `${API_BASE}/api/academics/admin`;

// ======================================================
// COMMON STYLES
// ======================================================

const card =
  "rounded-3xl bg-white shadow-sm ring-1 ring-[#075e59]/10";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition-all focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#075e59] px-5 py-3 text-sm font-bold text-white transition-all hover:bg-[#054a46] disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#075e59]/20 bg-white px-4 py-3 text-sm font-bold text-[#075e59] transition-all hover:bg-[#075e59]/5 disabled:cursor-not-allowed disabled:opacity-50";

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

const emptyForm = {
  program_id: "",
  academic_session_id: "",
  regulation_id: "",
  year_number: "",
  semester_id: "",
  exam_type_id: "",
};

const emptyMarks = {
  maximum_marks: "",
  minimum_pass_marks: "",
  weightage_percentage: "",
  examination_date: "",
  assessment_name: "",
};

const scopeFields = [
  "program_id",
  "academic_session_id",
  "regulation_id",
  "semester_id",
  "exam_type_id",
];

// ======================================================
// API HELPERS
// ======================================================

function getToken() {
  if (typeof window === "undefined") return "";

  return localStorage.getItem("admin_token") || "";
}

async function request(path, options = {}) {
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

function sameId(first, second) {
  return String(first) === String(second);
}

function normalizeType(value) {
  return String(value || "")
    .trim()
    .toUpperCase();
}

function validDecimal(value) {
  return (
    /^\d+(\.\d{1,2})?$/.test(String(value).trim()) &&
    Number.isFinite(Number(value))
  );
}

function yearLabel(year) {
  const labels = {
    1: "First Year",
    2: "Second Year",
    3: "Third Year",
    4: "Fourth Year",
    5: "Fifth Year",
    6: "Sixth Year",
  };

  return labels[year] || `Year ${year}`;
}

// ======================================================
// REUSABLE COMPONENTS
// ======================================================

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-slate-700">
        {label}
      </span>

      {children}
    </label>
  );
}

function SelectField({
  label,
  name,
  value,
  onChange,
  options = [],
  placeholder,
  disabled = false,
  labelKey,
}) {
  return (
    <Field label={label}>
      <select
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
        required
        className={inputClass}
      >
        <option value="">{placeholder}</option>

        {options.map((item) => (
          <option key={item.id} value={item.id}>
            {item[labelKey]}
          </option>
        ))}
      </select>
    </Field>
  );
}

function StatusBadge({ status }) {
  const value = status || "NOT CONFIGURED";

  const styles =
    value === "PUBLISHED"
      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
      : value === "DRAFT"
      ? "bg-amber-50 text-amber-700 ring-amber-200"
      : "bg-slate-100 text-slate-600 ring-slate-200";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-extrabold ring-1 ${styles}`}
    >
      {value === "PUBLISHED" && (
        <LockKeyhole size={12} />
      )}

      {value}
    </span>
  );
}

function StatCard({ icon: Icon, label, value, description }) {
  return (
    <div className={`${card} p-5`}>
      <div className="flex items-center gap-4">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#075e59]/10 text-[#075e59]">
          <Icon size={24} />
        </div>

        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            {label}
          </p>

          <p className="mt-1 text-3xl font-extrabold text-[#075e59]">
            {value}
          </p>
        </div>
      </div>

      {description && (
        <p className="mt-3 text-xs font-medium text-slate-500">
          {description}
        </p>
      )}
    </div>
  );
}

function MarksFields({
  values,
  onChange,
  prefix = "",
  showName = false,
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Field label="Maximum Marks *">
        <input
          type="number"
          min="0.01"
          max="999999.99"
          step="0.01"
          value={values.maximum_marks}
          onChange={(e) =>
            onChange("maximum_marks", e.target.value)
          }
          placeholder="Maximum marks"
          aria-label={`${prefix} maximum marks`}
          className={inputClass}
        />
      </Field>

      <Field label="Passing Marks *">
        <input
          type="number"
          min="0"
          max={values.maximum_marks || "999999.99"}
          step="0.01"
          value={values.minimum_pass_marks}
          onChange={(e) =>
            onChange(
              "minimum_pass_marks",
              e.target.value
            )
          }
          placeholder="Passing marks"
          aria-label={`${prefix} passing marks`}
          className={inputClass}
        />
      </Field>

      <Field label="Weightage % (Optional)">
        <input
          type="number"
          min="0"
          max="100"
          step="0.01"
          value={values.weightage_percentage}
          onChange={(e) =>
            onChange(
              "weightage_percentage",
              e.target.value
            )
          }
          placeholder="Weightage"
          className={inputClass}
        />
      </Field>

      <Field label="Exam Date (Optional)">
        <input
          type="date"
          value={values.examination_date}
          onChange={(e) =>
            onChange(
              "examination_date",
              e.target.value
            )
          }
          className={inputClass}
        />
      </Field>

      {showName && (
        <div className="sm:col-span-2 xl:col-span-4">
          <Field label="Assessment Name (Optional)">
            <input
              type="text"
              maxLength={150}
              value={values.assessment_name}
              onChange={(e) =>
                onChange(
                  "assessment_name",
                  e.target.value
                )
              }
              placeholder="Leave empty to generate automatically"
              className={inputClass}
            />
          </Field>
        </div>
      )}
    </div>
  );
}

// ======================================================
// MAIN PAGE
// ======================================================

export default function AssessmentConfigurationPage() {
  const [master, setMaster] = useState(emptyMaster);

  const [assessments, setAssessments] = useState([]);

  const [form, setForm] = useState({ ...emptyForm });

  const [showForm, setShowForm] = useState(false);

  const [mode, setMode] = useState("multiple");

  const [subjectType, setSubjectType] = useState("ALL");

  const [subjectSearch, setSubjectSearch] = useState("");

  const [selectedIds, setSelectedIds] = useState([]);

  const [subjectMarks, setSubjectMarks] = useState({});

  const [commonMarks, setCommonMarks] = useState({
    ...emptyMarks,
  });

  const [tableSearch, setTableSearch] = useState("");

  const [tableStatus, setTableStatus] = useState("ALL");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  // ====================================================
  // LOAD MASTER DATA
  // ====================================================

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [masterResponse, assessmentResponse] =
        await Promise.all([
          request("/bulk-marks/excel/master-data"),
          request("/assessments"),
        ]);

      setMaster({
        ...emptyMaster,
        ...(masterResponse.data || {}),
      });

      setAssessments(
        Array.isArray(assessmentResponse.data)
          ? assessmentResponse.data
          : assessmentResponse.data?.assessments ||
              []
      );

      return true;
    } catch (err) {
      setError(
        err.message || "Unable to load assessment data."
      );

      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ====================================================
  // DYNAMIC ACADEMIC FILTERS
  // ====================================================

  const filteredSessions = useMemo(() => {
    if (!form.program_id) return [];

    const sessionIds = new Set(
      master.programRegulations
        .filter((item) =>
          sameId(item.program_id, form.program_id)
        )
        .map((item) =>
          String(item.academic_session_id)
        )
    );

    return master.sessions.filter((item) =>
      sessionIds.has(String(item.id))
    );
  }, [
    master.sessions,
    master.programRegulations,
    form.program_id,
  ]);

  const filteredRegulations = useMemo(() => {
    if (
      !form.program_id ||
      !form.academic_session_id
    ) {
      return [];
    }

    const regulationIds = new Set(
      master.programRegulations
        .filter(
          (item) =>
            sameId(
              item.program_id,
              form.program_id
            ) &&
            sameId(
              item.academic_session_id,
              form.academic_session_id
            )
        )
        .map((item) => String(item.regulation_id))
    );

    return master.regulations.filter((item) =>
      regulationIds.has(String(item.id))
    );
  }, [
    master.regulations,
    master.programRegulations,
    form.program_id,
    form.academic_session_id,
  ]);

  const availableYears = useMemo(() => {
    const years = [
      ...new Set(
        master.semesters
          .filter((semester) =>
            sameId(
              semester.program_id,
              form.program_id
            )
          )
          .map((semester) =>
            Number(semester.year_number)
          )
          .filter(
            (year) =>
              Number.isInteger(year) && year > 0
          )
      ),
    ].sort((a, b) => a - b);

    return years.map((year) => ({
      id: year,
      name: yearLabel(year),
    }));
  }, [master.semesters, form.program_id]);

  const filteredSemesters = useMemo(() => {
    return master.semesters.filter(
      (semester) =>
        sameId(
          semester.program_id,
          form.program_id
        ) &&
        sameId(
          semester.year_number,
          form.year_number
        )
    );
  }, [
    master.semesters,
    form.program_id,
    form.year_number,
  ]);

  const semesterSubjects = useMemo(() => {
    return master.subjects.filter((subject) =>
      sameId(subject.semester_id, form.semester_id)
    );
  }, [master.subjects, form.semester_id]);

  const availableSubjectTypes = useMemo(() => {
    return [
      ...new Set(
        [
          ...master.subjectTypes.map(
            (item) => item.type_name
          ),

          ...semesterSubjects.map(
            (item) => item.subject_type
          ),
        ]
          .map(normalizeType)
          .filter(Boolean)
      ),
    ].sort();
  }, [master.subjectTypes, semesterSubjects]);

  const academicReady = scopeFields.every(
    (field) => Boolean(form[field])
  );

  const currentExam = master.examTypes.find(
    (item) => sameId(item.id, form.exam_type_id)
  );

  // ====================================================
  // EXISTING ASSESSMENT PROTECTION
  // ====================================================

  const existingMap = useMemo(() => {
    const map = new Map();

    if (!academicReady) return map;

    const records = [
      ...master.assessments,
      ...assessments,
    ];

    records.forEach((item) => {
      const matches = scopeFields.every((field) =>
        sameId(item[field], form[field])
      );

      if (matches) {
        map.set(String(item.subject_id), item);
      }
    });

    return map;
  }, [
    master.assessments,
    assessments,
    form,
    academicReady,
  ]);

  const availableSubjects = useMemo(() => {
    if (!academicReady) return [];

    return semesterSubjects.filter(
      (subject) =>
        !existingMap.has(String(subject.id))
    );
  }, [
    semesterSubjects,
    existingMap,
    academicReady,
  ]);

  const filteredSubjects = useMemo(() => {
    if (!academicReady) return [];

    const search = subjectSearch
      .trim()
      .toLowerCase();

    return semesterSubjects.filter((subject) => {
      const matchesType =
        subjectType === "ALL" ||
        normalizeType(subject.subject_type) ===
          subjectType;

      const matchesSearch =
        !search ||
        [
          subject.subject_name,
          subject.subject_code,
          subject.subject_type,
        ]
          .join(" ")
          .toLowerCase()
          .includes(search);

      return matchesType && matchesSearch;
    });
  }, [
    semesterSubjects,
    subjectType,
    subjectSearch,
    academicReady,
  ]);

  const visibleAvailable = useMemo(() => {
    return filteredSubjects.filter(
      (subject) =>
        !existingMap.has(String(subject.id))
    );
  }, [filteredSubjects, existingMap]);

  const selectedSubjects = useMemo(() => {
    return availableSubjects.filter((subject) =>
      selectedIds.includes(String(subject.id))
    );
  }, [availableSubjects, selectedIds]);

  // ====================================================
  // ELIGIBLE STUDENT COUNT
  // ====================================================

  const eligibleStudents = useMemo(() => {
    if (!academicReady) return 0;

    return master.enrollments
      .filter((item) =>
        [
          "program_id",
          "regulation_id",
          "academic_session_id",
          "semester_id",
        ].every((field) =>
          sameId(item[field], form[field])
        )
      )
      .reduce(
        (total, item) =>
          total + Number(item.total_students || 0),
        0
      );
  }, [
    master.enrollments,
    form,
    academicReady,
  ]);

  // ====================================================
  // ASSESSMENT STATISTICS
  // ====================================================

  const totalDraft = assessments.filter(
    (item) => item.publication_status === "DRAFT"
  ).length;

  const totalPublished = assessments.filter(
    (item) =>
      item.publication_status === "PUBLISHED"
  ).length;

  // ====================================================
  // RESET FORM
  // ====================================================

  const resetForm = () => {
    setForm({ ...emptyForm });

    setSelectedIds([]);
    setSubjectMarks({});
    setCommonMarks({ ...emptyMarks });
    setSubjectType("ALL");
    setSubjectSearch("");
    setMode("multiple");
  };

  // ====================================================
  // UPDATE ACADEMIC CONFIGURATION
  // ====================================================

  const updateForm = (event) => {
    const { name, value } = event.target;

    setError("");
    setSuccess("");

    setForm((previous) => {
      const next = {
        ...previous,
        [name]: value,
      };

      if (name === "program_id") {
        next.academic_session_id = "";
        next.regulation_id = "";
        next.year_number = "";
        next.semester_id = "";
        next.exam_type_id = "";
      }

      if (name === "academic_session_id") {
        next.regulation_id = "";
        next.year_number = "";
        next.semester_id = "";
        next.exam_type_id = "";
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

    setSelectedIds([]);
    setSubjectMarks({});
    setCommonMarks({ ...emptyMarks });
    setSubjectSearch("");
    setSubjectType("ALL");
  };

  // ====================================================
  // SELECTION MODES
  // ====================================================

  useEffect(() => {
    if (mode === "all") {
      setSelectedIds(
        availableSubjects.map((item) =>
          String(item.id)
        )
      );
    }
  }, [mode, availableSubjects]);

  const changeMode = (value) => {
    setMode(value);
    setSelectedIds([]);
    setSubjectMarks({});
    setError("");
  };

  const toggleSubject = (subject) => {
    if (existingMap.has(String(subject.id))) {
      return;
    }

    if (mode === "all") return;

    const id = String(subject.id);

    setSelectedIds((previous) => {
      if (previous.includes(id)) {
        return previous.filter(
          (item) => item !== id
        );
      }

      if (mode === "single") {
        return [id];
      }

      return [...previous, id];
    });

    setSubjectMarks((previous) => {
      if (previous[id]) return previous;

      return {
        ...previous,
        [id]: {
          ...commonMarks,
          assessment_name: "",
        },
      };
    });
  };

  const selectAllVisible = () => {
    if (mode !== "multiple") return;

    const ids = visibleAvailable.map((subject) =>
      String(subject.id)
    );

    setSelectedIds((previous) => [
      ...new Set([...previous, ...ids]),
    ]);

    setSubjectMarks((previous) => {
      const next = { ...previous };

      ids.forEach((id) => {
        if (!next[id]) {
          next[id] = {
            ...commonMarks,
            assessment_name: "",
          };
        }
      });

      return next;
    });
  };

  const clearSelection = () => {
    if (mode === "all") {
      setMode("multiple");
    }

    setSelectedIds([]);
  };

  // ====================================================
  // INDIVIDUAL MARKS CONFIGURATION
  // ====================================================

  const getMarks = (subjectId) => {
    return (
      subjectMarks[String(subjectId)] || {
        ...commonMarks,
        assessment_name: "",
      }
    );
  };

  const updateSubjectMarks = (
    subjectId,
    field,
    value
  ) => {
    const id = String(subjectId);

    setSubjectMarks((previous) => ({
      ...previous,

      [id]: {
        ...(previous[id] || {
          ...commonMarks,
          assessment_name: "",
        }),

        [field]: value,
      },
    }));
  };

  // ====================================================
  // COMMON MARKS CONFIGURATION
  // ====================================================

  const updateCommonMarks = (field, value) => {
    setCommonMarks((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const applyCommonMarks = () => {
    setError("");

    if (!selectedSubjects.length) {
      setError("Select subjects or labs first.");
      return;
    }

    const maximum = Number(
      commonMarks.maximum_marks
    );

    const minimum = Number(
      commonMarks.minimum_pass_marks
    );

    if (
      !validDecimal(commonMarks.maximum_marks) ||
      maximum <= 0 ||
      maximum > 999999.99 ||
      !validDecimal(
        commonMarks.minimum_pass_marks
      ) ||
      minimum < 0 ||
      minimum > maximum
    ) {
      setError(
        "Enter valid common maximum and passing marks."
      );

      return;
    }

    if (
      commonMarks.weightage_percentage !== "" &&
      (
        !validDecimal(
          commonMarks.weightage_percentage
        ) ||
        Number(
          commonMarks.weightage_percentage
        ) > 100
      )
    ) {
      setError(
        "Weightage must be between 0 and 100."
      );

      return;
    }

    setSubjectMarks((previous) => {
      const next = { ...previous };

      selectedSubjects.forEach((subject) => {
        const id = String(subject.id);

        next[id] = {
          ...commonMarks,

          assessment_name:
            previous[id]?.assessment_name || "",
        };
      });

      return next;
    });
  };

  // ====================================================
  // SAVE SINGLE OR BULK ASSESSMENTS
  // ====================================================

  const saveAssessments = async (event) => {
    event.preventDefault();

    if (saving || loading) return;

    setError("");
    setSuccess("");

    if (!academicReady || !form.year_number) {
      setError(
        "Please complete all academic details."
      );

      return;
    }

    if (!selectedSubjects.length) {
      setError(
        "Select at least one unconfigured subject or lab."
      );

      return;
    }

    if (selectedSubjects.length > 200) {
      setError(
        "A maximum of 200 assessments can be created at once."
      );

      return;
    }

    const items = [];

    for (const subject of selectedSubjects) {
      const values = getMarks(subject.id);

      const maximum = Number(
        values.maximum_marks
      );

      const minimum = Number(
        values.minimum_pass_marks
      );

      if (
        !validDecimal(values.maximum_marks) ||
        maximum <= 0 ||
        maximum > 999999.99
      ) {
        setError(
          `${subject.subject_name}: Enter valid maximum marks.`
        );

        return;
      }

      if (
        !validDecimal(
          values.minimum_pass_marks
        ) ||
        minimum < 0 ||
        minimum > maximum
      ) {
        setError(
          `${subject.subject_name}: Passing marks must be between 0 and ${maximum}.`
        );

        return;
      }

      const weightage =
        values.weightage_percentage === ""
          ? null
          : Number(
              values.weightage_percentage
            );

      if (
        weightage !== null &&
        (
          !validDecimal(
            values.weightage_percentage
          ) ||
          weightage < 0 ||
          weightage > 100
        )
      ) {
        setError(
          `${subject.subject_name}: Invalid weightage percentage.`
        );

        return;
      }

      const assessmentName =
        values.assessment_name.trim() ||
        `${subject.subject_name} - ${currentExam?.exam_name || "Assessment"}`;

      if (assessmentName.length > 150) {
        setError(
          `${subject.subject_name}: Assessment name exceeds 150 characters.`
        );

        return;
      }

      items.push({
        subject_id: Number(subject.id),

        assessment_name: assessmentName,

        maximum_marks: maximum,

        minimum_pass_marks: minimum,

        weightage_percentage: weightage,

        examination_date:
          values.examination_date || null,
      });
    }

    const payload = {
      program_id: Number(form.program_id),

      regulation_id: Number(form.regulation_id),

      academic_session_id: Number(
        form.academic_session_id
      ),

      semester_id: Number(form.semester_id),

      exam_type_id: Number(form.exam_type_id),

      assessments: items,
    };

    setSaving(true);

    try {
      // Use the verified bulk API for all modes.
      // A single subject is sent as a one-item array.

      const result = await request(
        "/assessments/bulk",
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );

      setSelectedIds([]);
      setSubjectMarks({});

      setMode("multiple");

      const refreshed = await loadData();

      setSuccess(
        result.message ||
          "Assessments created successfully."
      );

      if (!refreshed) {
        setError(
          "Assessments were saved, but refreshing failed. Click Refresh before creating more assessments."
        );
      }
    } catch (err) {
      setError(
        err.message ||
          "Unable to save assessments."
      );
    } finally {
      setSaving(false);
    }
  };

  // ====================================================
  // CONFIGURED ASSESSMENTS TABLE FILTERS
  // ====================================================

  const filteredAssessments = useMemo(() => {
    const search = tableSearch
      .trim()
      .toLowerCase();

    return assessments.filter((item) => {
      const subject = master.subjects.find(
        (subject) =>
          sameId(subject.id, item.subject_id)
      );

      const program = master.programs.find(
        (program) =>
          sameId(program.id, item.program_id)
      );

      const exam = master.examTypes.find(
        (exam) =>
          sameId(exam.id, item.exam_type_id)
      );

      const matchesSearch =
        !search ||
        [
          item.assessment_name,
          item.subject_name,
          item.subject_code,
          subject?.subject_name,
          subject?.subject_code,
          program?.program_name,
          exam?.exam_name,
        ]
          .join(" ")
          .toLowerCase()
          .includes(search);

      const matchesStatus =
        tableStatus === "ALL" ||
        item.publication_status === tableStatus;

      return matchesSearch && matchesStatus;
    });
  }, [
    assessments,
    master.subjects,
    master.programs,
    master.examTypes,
    tableSearch,
    tableStatus,
  ]);

  // ====================================================
  // PAGE UI
  // ====================================================

  return (
    <div className="space-y-6 pb-12">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-bold text-slate-500">
            Examination Management / Assessment Configuration
          </p>

          <h1 className="text-2xl font-extrabold text-[#075e59] sm:text-3xl">
            Assessment Configuration
          </h1>

          <p className="mt-2 text-sm font-medium text-slate-500">
            Configure year-wise examinations for subjects
            and practical labs.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={loadData}
            disabled={loading || saving}
            className={secondaryButton}
          >
            <RefreshCw
              size={18}
              className={
                loading ? "animate-spin" : ""
              }
            />

            Refresh
          </button>

          <button
            type="button"
            disabled={loading || saving}
            onClick={() =>
              setShowForm((previous) => !previous)
            }
            className={primaryButton}
          >
            {showForm ? (
              <X size={18} />
            ) : (
              <Plus size={18} />
            )}

            {showForm
              ? "Close Configuration"
              : "Add Assessments"}
          </button>
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl bg-rose-50 p-4 text-sm font-semibold text-rose-700 ring-1 ring-rose-200"
        >
          <AlertCircle
            size={20}
            className="shrink-0"
          />

          <span className="flex-1">{error}</span>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setError("")}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200"
        >
          <CheckCircle2
            size={20}
            className="shrink-0"
          />

          <span className="flex-1">
            {success}
          </span>

          <button
            type="button"
            aria-label="Dismiss success message"
            onClick={() => setSuccess("")}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          icon={ClipboardList}
          label="Total Assessments"
          value={assessments.length}
          description="All configured subject assessments"
        />

        <StatCard
          icon={BookOpen}
          label="Draft Assessments"
          value={totalDraft}
          description="Assessments available for marks entry"
        />

        <StatCard
          icon={CheckCircle2}
          label="Published Assessments"
          value={totalPublished}
          description="Published assessments are protected"
        />
      </div>

      {/* ASSESSMENT CONFIGURATION FORM */}

      {showForm && (
        <div className={`${card} overflow-hidden`}>

          {/* FORM HEADER */}

          <div className="border-b border-[#075e59]/10 bg-[#f5f1e7]/40 px-5 py-6 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#075e59] text-white">
                <Settings2 size={24} />
              </div>

              <div>
                <h2 className="text-xl font-extrabold text-[#075e59]">
                  Create Assessments
                </h2>

                <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
                  Configure single or multiple subject
                  examinations.
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={saveAssessments}
            noValidate
            className="space-y-8 p-5 sm:p-8"
          >
            <fieldset
              disabled={saving || loading}
              className="min-w-0 space-y-8 disabled:opacity-70"
            >

              {/* STEP 1: ACADEMIC CONFIGURATION */}

              <section className="space-y-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#075e59] text-sm font-bold text-white">
                    1
                  </span>

                  <h3 className="font-extrabold text-[#075e59]">
                    Academic Configuration
                  </h3>
                </div>

                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  <SelectField
                    label="Degree Program *"
                    name="program_id"
                    value={form.program_id}
                    onChange={updateForm}
                    options={master.programs}
                    labelKey="program_name"
                    placeholder="Select degree program"
                  />

                  <SelectField
                    label="Academic Session *"
                    name="academic_session_id"
                    value={form.academic_session_id}
                    onChange={updateForm}
                    options={filteredSessions}
                    labelKey="session_name"
                    placeholder="Select academic session"
                    disabled={!form.program_id}
                  />

                  <SelectField
                    label="Academic Regulation *"
                    name="regulation_id"
                    value={form.regulation_id}
                    onChange={updateForm}
                    options={filteredRegulations}
                    labelKey="regulation_name"
                    placeholder="Select regulation"
                    disabled={
                      !form.academic_session_id
                    }
                  />

                  <SelectField
                    label="Student Year *"
                    name="year_number"
                    value={form.year_number}
                    onChange={updateForm}
                    options={availableYears}
                    labelKey="name"
                    placeholder="Select student year"
                    disabled={!form.regulation_id}
                  />

                  <SelectField
                    label="Semester *"
                    name="semester_id"
                    value={form.semester_id}
                    onChange={updateForm}
                    options={filteredSemesters}
                    labelKey="semester_name"
                    placeholder="Select semester"
                    disabled={!form.year_number}
                  />

                  <SelectField
                    label="Examination Type *"
                    name="exam_type_id"
                    value={form.exam_type_id}
                    onChange={updateForm}
                    options={master.examTypes}
                    labelKey="exam_name"
                    placeholder="Select examination"
                    disabled={!form.semester_id}
                  />
                </div>

                {form.program_id &&
                  !filteredSessions.length && (
                    <div className="rounded-xl bg-amber-50 p-4 text-sm font-medium text-amber-800 ring-1 ring-amber-200">
                      No active academic session and
                      regulation mapping exists for this
                      program. Configure the program
                      regulation mapping first.
                    </div>
                  )}

                {academicReady && (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="flex items-center gap-3 rounded-2xl bg-[#075e59]/5 p-4">
                      <Users
                        size={24}
                        className="text-[#075e59]"
                      />

                      <div>
                        <p className="text-xs font-bold text-slate-500">
                          Eligible Students
                        </p>

                        <p className="text-xl font-extrabold text-[#075e59]">
                          {eligibleStudents}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-2xl bg-[#075e59]/5 p-4">
                      <BookOpen
                        size={24}
                        className="text-[#075e59]"
                      />

                      <div>
                        <p className="text-xs font-bold text-slate-500">
                          Semester Subjects
                        </p>

                        <p className="text-xl font-extrabold text-[#075e59]">
                          {semesterSubjects.length}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-2xl bg-[#075e59]/5 p-4">
                      <CheckCircle2
                        size={24}
                        className="text-[#075e59]"
                      />

                      <div>
                        <p className="text-xs font-bold text-slate-500">
                          Already Configured
                        </p>

                        <p className="text-xl font-extrabold text-[#075e59]">
                          {
                            semesterSubjects.filter(
                              (subject) =>
                                existingMap.has(
                                  String(subject.id)
                                )
                            ).length
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {academicReady &&
                  eligibleStudents === 0 && (
                    <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">
                      <AlertCircle
                        size={20}
                        className="shrink-0"
                      />

                      <p>
                        No eligible students are enrolled
                        in this academic configuration.
                        You can create assessments now,
                        but marks upload will require
                        eligible student enrollment.
                      </p>
                    </div>
                  )}
              </section>

              {/* STEP 2: CONFIGURATION MODE */}

              {academicReady && (
                <section className="space-y-5 border-t border-slate-100 pt-6">
                  <div className="flex items-center gap-3">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#075e59] text-sm font-bold text-white">
                      2
                    </span>

                    <h3 className="font-extrabold text-[#075e59]">
                      Configuration Mode
                    </h3>
                  </div>

                  <div className="grid gap-3 md:grid-cols-3">
                    {[
                      {
                        id: "single",
                        icon: BookOpen,
                        title: "Single Subject",
                        description:
                          "Configure one subject or lab.",
                      },

                      {
                        id: "multiple",
                        icon: Layers,
                        title: "Multiple Subjects",
                        description:
                          "Select specific subjects and labs.",
                      },

                      {
                        id: "all",
                        icon: GraduationCap,
                        title: "All Semester Subjects",
                        description:
                          "Select all unconfigured subjects.",
                      },
                    ].map((item) => {
                      const Icon = item.icon;

                      const active = mode === item.id;

                      return (
                        <button
                          type="button"
                          key={item.id}
                          aria-pressed={active}
                          onClick={() =>
                            changeMode(item.id)
                          }
                          className={`rounded-2xl border p-4 text-left transition-all ${
                            active
                              ? "border-[#075e59] bg-[#075e59]/5 ring-1 ring-[#075e59]"
                              : "border-slate-200 bg-white hover:border-[#075e59]/40"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <Icon
                              size={23}
                              className="text-[#075e59]"
                            />

                            {active && (
                              <CheckCircle2
                                size={19}
                                className="text-[#075e59]"
                              />
                            )}
                          </div>

                          <p className="mt-3 text-sm font-extrabold text-[#075e59]">
                            {item.title}
                          </p>

                          <p className="mt-1 text-xs leading-5 text-slate-500">
                            {item.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* STEP 3: SUBJECT SELECTION */}

              {academicReady && (
                <section className="space-y-5 border-t border-slate-100 pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#075e59] text-sm font-bold text-white">
                        3
                      </span>

                      <h3 className="font-extrabold text-[#075e59]">
                        Select Subjects & Labs
                      </h3>
                    </div>

                    <span className="rounded-full bg-[#075e59]/10 px-4 py-2 text-xs font-bold text-[#075e59]">
                      {selectedSubjects.length} selected
                    </span>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="relative">
                      <Search
                        size={18}
                        className="absolute left-4 top-3.5 text-slate-400"
                      />

                      <input
                        type="search"
                        value={subjectSearch}
                        onChange={(e) =>
                          setSubjectSearch(
                            e.target.value
                          )
                        }
                        placeholder="Search subject name or code..."
                        className={`${inputClass} pl-11`}
                      />
                    </div>

                    <select
                      value={subjectType}
                      onChange={(e) =>
                        setSubjectType(e.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="ALL">
                        All Subject Types
                      </option>

                      {availableSubjectTypes.map(
                        (type) => (
                          <option
                            key={type}
                            value={type}
                          >
                            {type}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  {mode === "multiple" && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={selectAllVisible}
                        disabled={
                          !visibleAvailable.length
                        }
                        className={secondaryButton}
                      >
                        <CheckSquare size={17} />

                        Select All Visible
                      </button>

                      <button
                        type="button"
                        onClick={clearSelection}
                        disabled={!selectedIds.length}
                        className={secondaryButton}
                      >
                        <Square size={17} />

                        Clear Selection
                      </button>
                    </div>
                  )}

                  {mode === "all" && (
                    <p className="rounded-xl bg-[#075e59]/5 p-3 text-xs font-semibold text-[#075e59]">
                      All unconfigured semester subjects
                      are selected, including subjects
                      hidden by the search or type filter.
                    </p>
                  )}

                  <div className="overflow-hidden rounded-2xl border border-slate-200">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[760px] text-left text-sm">
                        <thead className="bg-[#f5f1e7]/70 text-xs font-extrabold uppercase text-[#075e59]">
                          <tr>
                            <th className="w-14 px-4 py-4">
                              Select
                            </th>

                            <th className="px-4 py-4">
                              Code
                            </th>

                            <th className="px-4 py-4">
                              Subject Name
                            </th>

                            <th className="px-4 py-4">
                              Type
                            </th>

                            <th className="px-4 py-4">
                              Max / Pass
                            </th>

                            <th className="px-4 py-4">
                              Status
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {!filteredSubjects.length ? (
                            <tr>
                              <td
                                colSpan={6}
                                className="px-5 py-12 text-center text-slate-500"
                              >
                                No subjects found.
                              </td>
                            </tr>
                          ) : (
                            filteredSubjects.map(
                              (subject) => {
                                const id = String(
                                  subject.id
                                );

                                const existing =
                                  existingMap.get(id);

                                const checked =
                                  selectedIds.includes(
                                    id
                                  ) && !existing;

                                return (
                                  <tr
                                    key={id}
                                    className={`transition-colors ${
                                      existing
                                        ? "bg-slate-50/70"
                                        : checked
                                        ? "bg-[#075e59]/5"
                                        : "hover:bg-slate-50"
                                    }`}
                                  >
                                    <td className="px-4 py-4">
                                      {existing ? (
                                        <LockKeyhole
                                          size={17}
                                          className="text-slate-400"
                                        />
                                      ) : (
                                        <input
                                          type={
                                            mode ===
                                            "single"
                                              ? "radio"
                                              : "checkbox"
                                          }
                                          name={
                                            mode ===
                                            "single"
                                              ? "selected_subject"
                                              : undefined
                                          }
                                          checked={
                                            checked
                                          }
                                          disabled={
                                            mode ===
                                            "all"
                                          }
                                          onChange={() =>
                                            toggleSubject(
                                              subject
                                            )
                                          }
                                          aria-label={`Select ${subject.subject_name}`}
                                          className="h-4 w-4 cursor-pointer accent-[#075e59]"
                                        />
                                      )}
                                    </td>

                                    <td className="px-4 py-4 font-bold text-slate-600">
                                      {
                                        subject.subject_code
                                      }
                                    </td>

                                    <td className="px-4 py-4 font-bold text-[#075e59]">
                                      {
                                        subject.subject_name
                                      }
                                    </td>

                                    <td className="px-4 py-4">
                                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                                        {subject.subject_type ||
                                          "—"}
                                      </span>
                                    </td>

                                    <td className="px-4 py-4 text-slate-600">
                                      {existing
                                        ? `${existing.maximum_marks} / ${existing.minimum_pass_marks ?? "—"}`
                                        : "—"}
                                    </td>

                                    <td className="px-4 py-4">
                                      <StatusBadge
                                        status={
                                          existing?.publication_status
                                        }
                                      />
                                    </td>
                                  </tr>
                                );
                              }
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {!availableSubjects.length &&
                    semesterSubjects.length > 0 && (
                      <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
                        <CheckCircle2 size={20} />

                        All subjects are already
                        configured for this examination.
                      </div>
                    )}
                </section>
              )}

              {/* STEP 4: MARKS CONFIGURATION */}

              {academicReady &&
                selectedSubjects.length > 0 && (
                  <section className="space-y-5 border-t border-slate-100 pt-6">
                    <div className="flex items-center gap-3">
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#075e59] text-sm font-bold text-white">
                        4
                      </span>

                      <h3 className="font-extrabold text-[#075e59]">
                        Marks Configuration
                      </h3>
                    </div>

                    {/* COMMON MARKS */}

                    {mode !== "single" && (
                      <div className="space-y-4 rounded-2xl border border-[#075e59]/15 bg-[#f5f1e7]/30 p-5">
                        <div>
                          <h4 className="font-extrabold text-[#075e59]">
                            Common Marks Settings
                          </h4>

                          <p className="mt-1 text-xs leading-5 text-slate-500">
                            Apply common marks to selected
                            subjects, then customize each
                            subject or lab individually.
                          </p>
                        </div>

                        <MarksFields
                          values={commonMarks}
                          onChange={updateCommonMarks}
                          prefix="Common"
                        />

                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={applyCommonMarks}
                            className={primaryButton}
                          >
                            <CheckSquare size={17} />

                            Apply to{" "}
                            {selectedSubjects.length}{" "}
                            Subjects
                          </button>
                        </div>
                      </div>
                    )}

                    {/* INDIVIDUAL SUBJECT SETTINGS */}

                    <div className="space-y-4">
                      {selectedSubjects.map(
                        (subject, index) => {
                          const values = getMarks(
                            subject.id
                          );

                          return (
                            <div
                              key={subject.id}
                              className="overflow-hidden rounded-2xl border border-slate-200"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-[#075e59]/5 px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#075e59] text-sm font-bold text-white">
                                    {index + 1}
                                  </span>

                                  <div>
                                    <p className="font-extrabold text-[#075e59]">
                                      {
                                        subject.subject_name
                                      }
                                    </p>

                                    <p className="mt-1 text-xs font-semibold text-slate-500">
                                      {
                                        subject.subject_code
                                      }{" "}
                                      ·{" "}
                                      {
                                        subject.subject_type
                                      }
                                    </p>
                                  </div>
                                </div>

                                {mode !== "all" && (
                                  <button
                                    type="button"
                                    aria-label={`Remove ${subject.subject_name}`}
                                    onClick={() =>
                                      toggleSubject(
                                        subject
                                      )
                                    }
                                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                  >
                                    <X size={18} />
                                  </button>
                                )}
                              </div>

                              <div className="space-y-4 p-5">
                                <MarksFields
                                  values={values}
                                  prefix={
                                    subject.subject_name
                                  }
                                  showName
                                  onChange={(
                                    field,
                                    value
                                  ) =>
                                    updateSubjectMarks(
                                      subject.id,
                                      field,
                                      value
                                    )
                                  }
                                />

                                <div className="rounded-xl bg-slate-50 px-4 py-3">
                                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                                    Assessment Name Preview
                                  </p>

                                  <p className="mt-1 break-words text-sm font-bold text-[#075e59]">
                                    {values.assessment_name.trim() ||
                                      `${subject.subject_name} - ${currentExam?.exam_name || "Assessment"}`}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </section>
                )}
            </fieldset>

            {/* SAVE FOOTER */}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6">
              <div>
                <p className="text-sm font-extrabold text-[#075e59]">
                  {selectedSubjects.length} Assessment(s)
                  Selected
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Existing assessments will not be
                  overwritten.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    resetForm();
                    setShowForm(false);
                    setError("");
                  }}
                  className={secondaryButton}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    loading ||
                    !academicReady ||
                    !selectedSubjects.length
                  }
                  className={primaryButton}
                >
                  {saving ? (
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />
                  ) : (
                    <Plus size={18} />
                  )}

                  {saving
                    ? "Creating Assessments..."
                    : `Create ${selectedSubjects.length} Assessment(s)`}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* BULK MARKS UPLOAD SHORTCUT */}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#075e59]/15 bg-[#f5f1e7]/50 p-5">
        <div className="flex items-center gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#075e59] text-white">
            <FileSpreadsheet size={25} />
          </div>

          <div>
            <h3 className="font-extrabold text-[#075e59]">
              Bulk Student Marks Upload
            </h3>

            <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
              Upload student marks for configured
              draft assessments using Excel.
            </p>
          </div>
        </div>

        <Link
          href="/examinations/bulk-upload"
          className={primaryButton}
        >
          Go to Bulk Marks Upload

          <ArrowRight size={17} />
        </Link>
      </div>

      {/* CONFIGURED ASSESSMENTS TABLE */}

      <div className={`${card} overflow-hidden`}>
        <div className="border-b border-[#075e59]/10 bg-[#f5f1e7]/30 px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-[#075e59]">
                Configured Assessments
              </h2>

              <p className="mt-1 text-xs font-semibold text-slate-500">
                Showing {filteredAssessments.length} of{" "}
                {assessments.length} assessments
              </p>
            </div>

            <div className="flex w-full flex-wrap gap-3 lg:w-auto">
              <div className="relative min-w-[200px] flex-1">
                <Search
                  size={17}
                  className="absolute left-3.5 top-3.5 text-slate-400"
                />

                <input
                  type="search"
                  value={tableSearch}
                  onChange={(e) =>
                    setTableSearch(e.target.value)
                  }
                  placeholder="Search assessments..."
                  className={`${inputClass} pl-10`}
                />
              </div>

              <select
                value={tableStatus}
                onChange={(e) =>
                  setTableStatus(e.target.value)
                }
                className={`${inputClass} sm:w-[170px]`}
              >
                <option value="ALL">
                  All Statuses
                </option>

                <option value="DRAFT">
                  Draft
                </option>

                <option value="PUBLISHED">
                  Published
                </option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px] text-left text-sm">
            <thead className="bg-[#f5f1e7]/60 text-xs font-extrabold uppercase text-[#075e59]">
              <tr>
                <th className="px-5 py-4">
                  ID
                </th>

                <th className="px-5 py-4">
                  Assessment
                </th>

                <th className="px-5 py-4">
                  Program
                </th>

                <th className="px-5 py-4">
                  Year / Semester
                </th>

                <th className="px-5 py-4">
                  Subject
                </th>

                <th className="px-5 py-4">
                  Maximum
                </th>

                <th className="px-5 py-4">
                  Pass Marks
                </th>

                <th className="px-5 py-4">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#075e59]/5">
              {loading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-6 py-14 text-center"
                  >
                    <Loader2
                      size={28}
                      className="mx-auto animate-spin text-[#075e59]"
                    />

                    <p className="mt-3 text-sm text-slate-500">
                      Loading assessments...
                    </p>
                  </td>
                </tr>
              ) : !filteredAssessments.length ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-6 py-14 text-center"
                  >
                    <ClipboardList
                      size={38}
                      className="mx-auto text-slate-300"
                    />

                    <p className="mt-3 font-semibold text-slate-500">
                      No assessments found.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredAssessments.map((item) => {
                  const subject =
                    master.subjects.find((subject) =>
                      sameId(
                        subject.id,
                        item.subject_id
                      )
                    );

                  const program =
                    master.programs.find((program) =>
                      sameId(
                        program.id,
                        item.program_id
                      )
                    );

                  const semester =
                    master.semesters.find(
                      (semester) =>
                        sameId(
                          semester.id,
                          item.semester_id
                        )
                    );

                  const exam =
                    master.examTypes.find((exam) =>
                      sameId(
                        exam.id,
                        item.exam_type_id
                      )
                    );

                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-[#f5f1e7]/40"
                    >
                      <td className="px-5 py-4 font-semibold text-slate-500">
                        #{item.id}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-bold text-[#075e59]">
                          {item.assessment_name ||
                            "Assessment"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {item.exam_name ||
                            exam?.exam_name ||
                            "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-600">
                        {item.program_name ||
                          program?.program_name ||
                          "—"}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-700">
                          {semester?.year_number
                            ? yearLabel(
                                semester.year_number
                              )
                            : "—"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {item.semester_name ||
                            semester?.semester_name ||
                            "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-700">
                          {item.subject_name ||
                            subject?.subject_name ||
                            "—"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {item.subject_code ||
                            subject?.subject_code ||
                            "—"}{" "}
                          ·{" "}
                          {item.subject_type ||
                            subject?.subject_type ||
                            "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4 font-bold text-slate-700">
                        {item.maximum_marks}
                      </td>

                      <td className="px-5 py-4 font-bold text-slate-700">
                        {item.minimum_pass_marks ??
                          "—"}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge
                          status={
                            item.publication_status
                          }
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}