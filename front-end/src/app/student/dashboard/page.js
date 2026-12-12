"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import { useAuth } from "@/hooks/useAuth";
import api from "@/lib/axios";
import { authStorage } from "@/lib/authStorage";

import {
  GraduationCap,
  UserRound,
  BookOpen,
  ClipboardList,
  CalendarDays,
  Building2,
  Award,
  AlertCircle,
  Loader2,
  RefreshCw,
  LogOut,
  ShieldCheck,
  Layers,
  Printer,
  RotateCcw,
} from "lucide-react";

// ==================================================
// API CONFIGURATION
// ==================================================

const ENDPOINTS = {
  profile: "/academics/student/profile",
  semesters: "/academics/student/semesters",
  results: "/academics/student/results",
};

const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const cardClass =
  "rounded-2xl border border-slate-200 bg-white shadow-sm";

const selectClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 outline-none transition focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10 disabled:bg-slate-50 disabled:opacity-60";

const DEFAULT_FILTERS = {
  session: "all",
  year: "all",
  semester: "all",
  examination: "all",
};

// ==================================================
// HELPER FUNCTIONS
// ==================================================

function display(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "—";
  }

  return String(value);
}

function getArray(data, possibleKeys = []) {
  if (Array.isArray(data)) return data;

  if (!data || typeof data !== "object") return [];

  for (const key of possibleKeys) {
    if (Array.isArray(data[key])) return data[key];
  }

  return [];
}

function getProfile(data) {
  if (!data || typeof data !== "object") return null;

  if (data.student && typeof data.student === "object") {
    return data.student;
  }

  if (data.profile && typeof data.profile === "object") {
    return data.profile;
  }

  return data;
}

function getStudentName(student) {
  if (!student) return "Student";

  const fullName = [
    student.first_name,
    student.last_name,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return fullName || student.name || "Student";
}

function getPhotoUrl(student) {
  const value =
    student?.profile_image ||
    student?.photo_url ||
    student?.student_photo ||
    student?.photo ||
    student?.passport_photo;

  if (!value || typeof value !== "string") return "";

  const path = value.trim();

  if (!path) return "";

  if (/^https?:\/\//i.test(path)) return path;

  if (path.startsWith("data:image/")) return path;

  if (path.startsWith("//")) return "";

  return `${API_ORIGIN}${
    path.startsWith("/") ? path : `/${path}`
  }`;
}

function getSemesterLabel(item) {
  return (
    item?.semester_name ||
    item?.semester_label ||
    (item?.semester_number != null
      ? `Semester ${item.semester_number}`
      : item?.semester != null
      ? `Semester ${item.semester}`
      : "—")
  );
}

function getYearLabel(year) {
  const number = Number(year);

  const labels = {
    1: "First Year",
    2: "Second Year",
    3: "Third Year",
    4: "Fourth Year",
    5: "Fifth Year",
    6: "Sixth Year",
  };

  return labels[number] || `Year ${year}`;
}

function getExamLabel(result) {
  return (
    result.exam_name ||
    result.exam_type_name ||
    result.assessment_name ||
    "Examination"
  );
}

function getExamKey(result) {
  return String(
    result.exam_code ||
      result.exam_type_id ||
      getExamLabel(result)
  );
}

function getResultStatus(result) {
  const status = String(
    result.result_status ||
      result.status ||
      "PENDING"
  ).toUpperCase();

  if (status === "AB") return "ABSENT";
  if (status === "FAILED") return "FAIL";
  if (status === "PASSED") return "PASS";

  return status;
}

function numericValue(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function getObtainedMarks(result) {
  return numericValue(
    result.marks_obtained ??
      result.obtained_marks ??
      result.marks
  );
}

function getMaximumMarks(result) {
  return numericValue(
    result.maximum_marks ?? result.max_marks
  );
}

function formatMarks(value) {
  const number = numericValue(value);

  if (number === null) return "—";

  return Number.isInteger(number)
    ? String(number)
    : number.toFixed(2);
}

function getSessionLabel(item) {
  return (
    item.session_name ||
    item.academic_session_name ||
    `Session ${item.academic_session_id}`
  );
}

function uniqueOptions(records, getValue, getLabel) {
  const options = new Map();

  records.forEach((record) => {
    const value = getValue(record);

    if (
      value !== null &&
      value !== undefined &&
      value !== ""
    ) {
      options.set(String(value), getLabel(record));
    }
  });

  return Array.from(options, ([value, label]) => ({
    value,
    label,
  }));
}

function matches(value, selected) {
  return (
    selected === "all" ||
    String(value) === String(selected)
  );
}

// ==================================================
// REUSABLE COMPONENTS
// ==================================================

function StatusBadge({ status }) {
  const value = String(
    status || "PENDING"
  ).toUpperCase();

  let styles = "bg-amber-50 text-amber-700";

  if (
    ["PASS", "PROMOTED", "COMPLETED", "ENROLLED"].includes(
      value
    )
  ) {
    styles = "bg-emerald-50 text-emerald-700";
  } else if (
    ["FAIL", "FAILED", "DETAINED"].includes(value)
  ) {
    styles = "bg-red-50 text-red-700";
  } else if (
    ["ABSENT", "AB"].includes(value)
  ) {
    styles = "bg-orange-50 text-orange-700";
  } else if (value === "RECORDED") {
    styles = "bg-blue-50 text-blue-700";
  }

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ${styles}`}
    >
      {value}
    </span>
  );
}

function ProfilePhoto({
  src,
  name,
  size = "large",
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const classes =
    size === "small"
      ? "h-9 w-9"
      : "h-20 w-20 sm:h-24 sm:w-24";

  return (
    <div
      className={`${classes} flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-emerald-50 text-[#075e59] shadow-sm`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={`${name} profile`}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <UserRound
          size={size === "small" ? 18 : 34}
        />
      )}
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="flex items-center gap-1.5 text-slate-500">
        <Icon size={13} />
        {label}
      </span>

      <span className="min-w-0 truncate text-right font-semibold text-slate-900">
        {display(value)}
      </span>
    </div>
  );
}

function DetailItem({ label, value }) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2.5">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>

      <p className="mt-1 break-words text-xs font-semibold text-slate-900">
        {display(value)}
      </p>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[11px] font-semibold text-slate-600">
        {label}
      </span>

      <select
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        disabled={disabled}
        className={selectClass}
      >
        <option value="all">
          {placeholder}
        </option>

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

function EmptyState({ title, message }) {
  return (
    <div className="px-5 py-12 text-center">
      <ClipboardList
        size={30}
        className="mx-auto text-slate-300"
      />

      <p className="mt-3 text-sm font-semibold text-slate-700">
        {title}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        {message}
      </p>
    </div>
  );
}

// ==================================================
// MAIN STUDENT DASHBOARD
// ==================================================

export default function StudentDashboardPage() {
  const router = useRouter();

  const {
    user,
    role,
    token,
    loading: authLoading,
    isAuthenticated,
    logout,
  } = useAuth();

  const [student, setStudent] = useState(null);
  const [semesters, setSemesters] = useState([]);
  const [results, setResults] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [error, setError] = useState("");
  const [semestersMessage, setSemestersMessage] =
    useState("");
  const [resultsMessage, setResultsMessage] =
    useState("");

  const [filters, setFilters] = useState({
    ...DEFAULT_FILTERS,
  });

  const logoutInProgress = useRef(false);

  // ==================================================
  // LOGOUT
  // ==================================================

  const handleLogout = useCallback(() => {
    if (logoutInProgress.current) return;

    logoutInProgress.current = true;

    setLoggingOut(true);

    logout("student");

    router.replace("/student/login");
  }, [logout, router]);

  // ==================================================
  // AUTHENTICATION
  // ==================================================

  const validStudentSession =
    !authLoading &&
    isAuthenticated &&
    role === "student" &&
    user?.role === "student" &&
    Boolean(token);

  useEffect(() => {
    if (
      authLoading ||
      logoutInProgress.current
    ) {
      return;
    }

    const storedToken =
      authStorage.getToken("student");

    if (!validStudentSession || !storedToken) {
      router.replace("/student/login");
    }
  }, [
    authLoading,
    validStudentSession,
    router,
  ]);

  // ==================================================
  // LOAD STUDENT DATA
  // ==================================================

  const loadDashboard = useCallback(
    async ({ signal, silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");
      setSemestersMessage("");
      setResultsMessage("");

      const isCancelled = () =>
        Boolean(signal?.aborted) ||
        logoutInProgress.current;

      const handleAuthenticationError = (err) => {
        if (
          err?.response?.status === 401 ||
          err?.response?.status === 403
        ) {
          handleLogout();
          return true;
        }

        return false;
      };

      try {
        const studentToken =
          authStorage.getToken("student");

        if (!studentToken) {
          handleLogout();
          return;
        }

        const config = {
          headers: {
            Authorization: `Bearer ${studentToken}`,
          },

          ...(signal ? { signal } : {}),
        };

        // Load student profile

        const profileResponse = await api.get(
          ENDPOINTS.profile,
          config
        );

        if (isCancelled()) return;

        if (
          !profileResponse.data?.success ||
          !profileResponse.data?.data
        ) {
          throw new Error(
            profileResponse.data?.message ||
              "Unable to retrieve student profile."
          );
        }

        const profile = getProfile(
          profileResponse.data.data
        );

        if (!profile) {
          throw new Error(
            "Student profile response is empty."
          );
        }

        setStudent(profile);

        // Load academic history and published results

        const [
          semesterResponse,
          resultResponse,
        ] = await Promise.allSettled([
          api.get(ENDPOINTS.semesters, config),
          api.get(ENDPOINTS.results, config),
        ]);

        if (isCancelled()) return;

        if (
          semesterResponse.status === "fulfilled"
        ) {
          const payload =
            semesterResponse.value.data;

          if (payload?.success) {
            setSemesters(
              getArray(payload.data, [
                "semesters",
                "history",
                "academic_history",
                "records",
              ])
            );
          } else {
            setSemesters([]);

            setSemestersMessage(
              payload?.message ||
                "Academic history is unavailable."
            );
          }
        } else {
          if (
            handleAuthenticationError(
              semesterResponse.reason
            )
          ) {
            return;
          }

          setSemesters([]);

          setSemestersMessage(
            semesterResponse.reason?.response?.data
              ?.message ||
              "Academic history is currently unavailable."
          );
        }

        if (
          resultResponse.status === "fulfilled"
        ) {
          const payload = resultResponse.value.data;

          if (payload?.success) {
            setResults(
              getArray(payload.data, [
                "results",
                "assessments",
                "marks",
                "records",
              ])
            );
          } else {
            setResults([]);

            setResultsMessage(
              payload?.message ||
                "Examination results are unavailable."
            );
          }
        } else {
          if (
            handleAuthenticationError(
              resultResponse.reason
            )
          ) {
            return;
          }

          setResults([]);

          setResultsMessage(
            resultResponse.reason?.response?.data
              ?.message ||
              "Examination results are currently unavailable."
          );
        }
      } catch (err) {
        if (isCancelled()) return;

        if (handleAuthenticationError(err)) return;

        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Unable to load student dashboard."
        );
      } finally {
        if (!isCancelled()) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [handleLogout]
  );

  useEffect(() => {
    if (
      !validStudentSession ||
      logoutInProgress.current
    ) {
      return;
    }

    const controller = new AbortController();

    loadDashboard({
      signal: controller.signal,
    });

    return () => controller.abort();
  }, [validStudentSession, loadDashboard]);

  // ==================================================
  // DYNAMIC STUDENT PROFILE
  // ==================================================

  const studentName = getStudentName(student);

  const photoUrl = getPhotoUrl(student);

  const currentSemesterRecord = semesters.find(
    (item) =>
      Number(item.semester_number) ===
        Number(student?.current_semester) &&
      Number(item.academic_session_id) ===
        Number(student?.academic_session_id)
  );

  const currentSemesterLabel =
    currentSemesterRecord
      ? getSemesterLabel(currentSemesterRecord)
      : student?.current_semester != null
      ? `Semester ${student.current_semester}`
      : "—";

  const programLabel =
    student?.program_name ||
    student?.degree_program_name ||
    "";

  const departmentLabel =
    student?.department_name ||
    student?.department_id;

  const detailFields = [
    {
      label: "Roll Number",
      value: student?.roll_number,
    },
    {
      label: "Email Address",
      value: student?.email,
    },
    {
      label: "Phone Number",
      value: student?.phone,
    },
    {
      label: "Date of Birth",
      value: student?.date_of_birth,
    },
    {
      label: "Gender",
      value: student?.gender,
    },
    {
      label: "Father's Name",
      value: student?.father_name,
    },
    {
      label: "Mother's Name",
      value: student?.mother_name,
    },
    {
      label: "Academic Session",
      value:
        student?.session_name ||
        student?.academic_session_name ||
        student?.academic_session_id,
    },
    {
      label: "Regulation",
      value:
        student?.regulation_code ||
        student?.regulation_name ||
        student?.regulation_id,
    },
    {
      label: "Guardian Phone",
      value: student?.guardian_phone,
    },
    {
      label: "Emergency Contact",
      value: student?.emergency_contact,
    },
    {
      label: "Address",
      value: student?.address,
    },
  ];

  // ==================================================
  // DYNAMIC ACADEMIC FILTERS
  // ==================================================

  const academicRecords = useMemo(
    () => [...semesters, ...results],
    [semesters, results]
  );

  // Academic sessions

  const sessionOptions = useMemo(
    () =>
      uniqueOptions(
        academicRecords,
        (item) => item.academic_session_id,
        getSessionLabel
      ),
    [academicRecords]
  );

  // Years based on selected session

  const yearOptions = useMemo(
    () =>
      uniqueOptions(
        academicRecords.filter((item) =>
          matches(
            item.academic_session_id,
            filters.session
          )
        ),
        (item) => item.year_number,
        (item) => getYearLabel(item.year_number)
      ).sort(
        (a, b) =>
          Number(a.value) - Number(b.value)
      ),
    [academicRecords, filters.session]
  );

  // Semesters based on session and year

  const semesterOptions = useMemo(
    () =>
      uniqueOptions(
        academicRecords
          .filter(
            (item) =>
              matches(
                item.academic_session_id,
                filters.session
              ) &&
              matches(
                item.year_number,
                filters.year
              )
          )
          .sort(
            (a, b) =>
              Number(a.year_number) -
                Number(b.year_number) ||
              Number(a.semester_number) -
                Number(b.semester_number)
          ),
        (item) => item.semester_id,
        getSemesterLabel
      ),
    [
      academicRecords,
      filters.session,
      filters.year,
    ]
  );

  // Results matching academic configuration

  const academicResults = useMemo(
    () =>
      results.filter(
        (result) =>
          matches(
            result.academic_session_id,
            filters.session
          ) &&
          matches(
            result.year_number,
            filters.year
          ) &&
          matches(
            result.semester_id,
            filters.semester
          )
      ),
    [
      results,
      filters.session,
      filters.year,
      filters.semester,
    ]
  );

  // Examination types from published results

  const examinationOptions = useMemo(
    () =>
      uniqueOptions(
        [...academicResults].sort(
          (a, b) =>
            Number(a.display_order || 0) -
            Number(b.display_order || 0)
        ),
        getExamKey,
        getExamLabel
      ),
    [academicResults]
  );

  // Reset dependent filters automatically

  const changeFilter = (field, value) => {
    setFilters((previous) => {
      const next = {
        ...previous,
        [field]: value,
      };

      if (field === "session") {
        next.year = "all";
        next.semester = "all";
        next.examination = "all";
      }

      if (field === "year") {
        next.semester = "all";
        next.examination = "all";
      }

      if (field === "semester") {
        next.examination = "all";
      }

      return next;
    });
  };

  const resetFilters = () => {
    setFilters({ ...DEFAULT_FILTERS });
  };

  // Validate filters after data refresh

  useEffect(() => {
    setFilters((previous) => {
      const next = { ...previous };

      const exists = (options, value) =>
        value === "all" ||
        options.some(
          (option) => option.value === value
        );

      if (
        !exists(sessionOptions, next.session)
      ) {
        return { ...DEFAULT_FILTERS };
      }

      if (!exists(yearOptions, next.year)) {
        next.year = "all";
        next.semester = "all";
        next.examination = "all";
      } else if (
        !exists(semesterOptions, next.semester)
      ) {
        next.semester = "all";
        next.examination = "all";
      } else if (
        !exists(
          examinationOptions,
          next.examination
        )
      ) {
        next.examination = "all";
      }

      const changed = Object.keys(next).some(
        (key) => next[key] !== previous[key]
      );

      return changed ? next : previous;
    });
  }, [
    sessionOptions,
    yearOptions,
    semesterOptions,
    examinationOptions,
  ]);

  // ==================================================
  // FILTERED RESULTS
  // ==================================================

  const filteredResults = useMemo(
    () =>
      academicResults
        .filter((result) =>
          matches(
            getExamKey(result),
            filters.examination
          )
        )
        .sort(
          (a, b) =>
            Number(a.year_number || 0) -
              Number(b.year_number || 0) ||
            Number(a.semester_number || 0) -
              Number(b.semester_number || 0) ||
            Number(a.display_order || 0) -
              Number(b.display_order || 0) ||
            String(a.subject_name || "").localeCompare(
              String(b.subject_name || "")
            )
        ),
    [
      academicResults,
      filters.examination,
    ]
  );

  // ==================================================
  // GROUP RESULTS BY SESSION, SEMESTER AND EXAM
  // ==================================================

  const resultGroups = useMemo(() => {
    const groups = new Map();

    filteredResults.forEach((result) => {
      const key = [
        result.academic_session_id,
        result.semester_id,
        result.regulation_name || "",
        getExamKey(result),
      ].join("-");

      if (!groups.has(key)) {
        groups.set(key, {
          key,
          session: getSessionLabel(result),
          year: getYearLabel(
            result.year_number
          ),
          semester: getSemesterLabel(result),
          examination: getExamLabel(result),
          regulation: result.regulation_name,
          records: [],
        });
      }

      groups.get(key).records.push(result);
    });

    return Array.from(groups.values());
  }, [filteredResults]);

  // ==================================================
  // RESULT STATISTICS
  // ==================================================

  const statistics = useMemo(() => {
    let obtained = 0;
    let maximum = 0;
    let passed = 0;
    let failed = 0;
    let absent = 0;
    let pending = 0;
    let recorded = 0;

    filteredResults.forEach((result) => {
      const status = getResultStatus(result);

      const marks = getObtainedMarks(result);

      const max = getMaximumMarks(result);

      if (status === "PASS") {
        passed++;
      } else if (status === "FAIL") {
        failed++;
      } else if (status === "ABSENT") {
        absent++;
      } else if (
        status === "PENDING" ||
        marks === null
      ) {
        pending++;
      } else {
        recorded++;
      }

      // Include absent assessments as zero marks.
      // Exclude pending assessments from percentage.

      if (
        status !== "PENDING" &&
        max !== null &&
        max > 0 &&
        (
          status === "ABSENT" ||
          marks !== null
        )
      ) {
        maximum += max;

        obtained +=
          status === "ABSENT"
            ? 0
            : marks;
      }
    });

    const percentage =
      maximum > 0
        ? (obtained / maximum) * 100
        : null;

    return {
      total: filteredResults.length,
      obtained,
      maximum,
      passed,
      failed,
      absent,
      pending,
      recorded,
      percentage,
    };
  }, [filteredResults]);

  // ==================================================
  // PRINT RESULTS
  // ==================================================

  const handlePrint = () => {
    if (!filteredResults.length) return;

    window.print();
  };

  // ==================================================
  // LOADING SCREEN
  // ==================================================

  if (
    authLoading ||
    loggingOut ||
    loading ||
    !validStudentSession
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <Loader2
            size={32}
            className="mx-auto animate-spin text-[#075e59]"
          />

          <p className="mt-3 text-sm text-slate-500">
            {loggingOut
              ? "Signing out..."
              : "Loading your dashboard..."}
          </p>
        </div>
      </main>
    );
  }

  // ==================================================
  // ERROR SCREEN
  // ==================================================

  if (error && !student) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-sm">
          <AlertCircle
            size={32}
            className="mx-auto text-red-500"
          />

          <h1 className="mt-3 text-lg font-bold text-slate-900">
            Unable to Load Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {error}
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => loadDashboard()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#075e59] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <RefreshCw size={15} />
              Try Again
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
            >
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </div>
      </main>
    );
  }

  // ==================================================
  // DASHBOARD UI
  // ==================================================

  return (
    <main className="student-dashboard min-h-screen bg-slate-50">

      {/* HEADER */}

      <header className="no-print sticky top-0 z-20 border-b border-emerald-900/20 bg-[#075e59] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <GraduationCap size={20} />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold sm:text-base">
                MVN JS & RVR COLLEGE
              </h1>

              <p className="text-[11px] text-emerald-100">
                Student Dashboard
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-2.5 sm:flex">
              <div className="text-right">
                <p className="text-xs font-semibold text-white">
                  {studentName}
                </p>

                <p className="text-[10px] text-emerald-100">
                  {display(
                    student?.registration_number
                  )}
                </p>
              </div>

              <ProfilePhoto
                src={photoUrl}
                name={studentName}
                size="small"
              />
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Logout"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
            >
              {loggingOut ? (
                <Loader2
                  size={14}
                  className="animate-spin"
                />
              ) : (
                <LogOut size={14} />
              )}

              <span className="hidden sm:inline">
                Logout
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}

      <div className="dashboard-content mx-auto max-w-6xl space-y-4 p-4 sm:p-6">

        {error && (
          <div
            role="alert"
            className="no-print flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
          >
            <AlertCircle size={15} />
            {error}
          </div>
        )}

        {/* STUDENT PROFILE AND DETAILS */}

        <div className="no-print grid gap-4 lg:grid-cols-3">

          {/* PROFILE CARD */}

          <aside className="lg:col-span-1">
            <div className={`${cardClass} h-full p-5`}>
              <div className="flex flex-col items-center text-center">
                <ProfilePhoto
                  src={photoUrl}
                  name={studentName}
                />

                <h2 className="mt-3 text-base font-bold text-slate-900">
                  {studentName}
                </h2>

                <p className="mt-0.5 text-xs text-slate-500">
                  {display(
                    student?.registration_number
                  )}
                </p>

                {programLabel && (
                  <span className="mt-2 inline-flex max-w-full items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#075e59]">
                    <span className="truncate">
                      {programLabel}
                    </span>
                  </span>
                )}
              </div>

              <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
                <InfoRow
                  icon={BookOpen}
                  label="Year"
                  value={student?.current_year}
                />

                <InfoRow
                  icon={CalendarDays}
                  label="Semester"
                  value={currentSemesterLabel}
                />

                <InfoRow
                  icon={Layers}
                  label="Section"
                  value={
                    student?.section_name ||
                    student?.section_id
                  }
                />

                <InfoRow
                  icon={Building2}
                  label="Department"
                  value={departmentLabel}
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  loadDashboard({ silent: true })
                }
                disabled={refreshing}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#075e59]/20 px-3 py-2 text-xs font-semibold text-[#075e59] transition hover:bg-emerald-50/50 disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={
                    refreshing
                      ? "animate-spin"
                      : ""
                  }
                />

                {refreshing
                  ? "Refreshing..."
                  : "Refresh"}
              </button>
            </div>
          </aside>

          {/* STUDENT DETAILS */}

          <section className="lg:col-span-2">
            <div className={`${cardClass} h-full p-5`}>
              <div className="flex items-center gap-2">
                <UserRound
                  size={16}
                  className="text-[#075e59]"
                />

                <h2 className="text-sm font-bold text-slate-900">
                  Student Details
                </h2>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {detailFields.map((field) => (
                  <DetailItem
                    key={field.label}
                    label={field.label}
                    value={field.value}
                  />
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* EXAMINATION RESULTS SECTION */}

        <section className={`${cardClass} no-print overflow-hidden`}>

          {/* Header */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">

            <div className="flex items-center gap-2">
              <Award size={17} className="text-[#075e59]" />

              <h2 className="text-sm font-bold text-slate-900">
                Examination Results
              </h2>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              disabled={!filteredResults.length || refreshing}
              className="inline-flex items-center gap-2 rounded-lg bg-[#075e59] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#064b47] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Printer size={14} />
              Print Results
            </button>

          </div>

          {/* Compact Filters */}

          <div className="border-b border-slate-100 bg-slate-50/50 p-4">

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">

              <FilterSelect
                label="Academic Session"
                value={filters.session}
                options={sessionOptions}
                placeholder="All Sessions"
                onChange={(value) =>
                  changeFilter("session", value)
                }
              />

              <FilterSelect
                label="Year"
                value={filters.year}
                options={yearOptions}
                placeholder="All Years"
                onChange={(value) =>
                  changeFilter("year", value)
                }
              />

              <FilterSelect
                label="Semester"
                value={filters.semester}
                options={semesterOptions}
                placeholder="All Semesters"
                onChange={(value) =>
                  changeFilter("semester", value)
                }
              />

              <FilterSelect
                label="Examination"
                value={filters.examination}
                options={examinationOptions}
                placeholder="All Examinations"
                onChange={(value) =>
                  changeFilter("examination", value)
                }
              />

            </div>

            {Object.values(filters).some(
              (value) => value !== "all"
            ) && (
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#075e59] hover:underline"
                >
                  <RotateCcw size={12} />
                  Reset Filters
                </button>
              </div>
            )}

          </div>

          {/* Results */}

          {!filteredResults.length ? (

            <EmptyState
              title="No Results to Display"
              message={
                resultsMessage ||
                "No published results are available for the selected filters."
              }
            />

          ) : (

            <div className="space-y-4 p-4">

              {resultGroups.map((group) => {

                const totals = group.records.reduce(
                  (summary, result) => {

                    const status = getResultStatus(result);
                    const obtained = getObtainedMarks(result);
                    const maximum = getMaximumMarks(result);

                    if (
                      status !== "PENDING" &&
                      maximum !== null &&
                      maximum > 0 &&
                      (status === "ABSENT" || obtained !== null)
                    ) {
                      summary.maximum += maximum;

                      summary.obtained +=
                        status === "ABSENT" ? 0 : obtained;
                    }

                    return summary;

                  },
                  { obtained: 0, maximum: 0 }
                );

                return (

                  <div
                    key={group.key}
                    className="overflow-hidden rounded-xl border border-slate-200"
                  >

                    {/* Examination Title */}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#075e59]/5 px-4 py-3">

                      <div>
                        <h3 className="text-sm font-bold text-[#075e59]">
                          {group.examination}
                        </h3>

                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {group.semester} · {group.session}
                        </p>
                      </div>

                      <span className="text-[11px] font-medium text-slate-500">
                        {group.records.length} Assessments
                      </span>

                    </div>

                    {/* Marks Table */}

                    <div className="overflow-x-auto">

                      <table className="w-full min-w-[580px] text-left text-xs">

                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="w-12 px-3 py-2.5 font-semibold">
                              S.No
                            </th>

                            <th className="px-3 py-2.5 font-semibold">
                              Subject
                            </th>

                            <th className="px-3 py-2.5 text-center font-semibold">
                              Max Marks
                            </th>

                            <th className="px-3 py-2.5 text-center font-semibold">
                              Pass Marks
                            </th>

                            <th className="px-3 py-2.5 text-center font-semibold">
                              Obtained
                            </th>

                            <th className="px-3 py-2.5 text-center font-semibold">
                              Result
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">

                          {group.records.map((result, index) => {

                            const status = getResultStatus(result);

                            return (

                              <tr
                                key={
                                  result.assessment_id ??
                                  result.mark_id ??
                                  result.id ??
                                  index
                                }
                                className="hover:bg-slate-50/60"
                              >

                                <td className="px-3 py-3 text-slate-500">
                                  {index + 1}
                                </td>

                                <td className="px-3 py-3">

                                  <p className="font-semibold text-slate-900">
                                    {display(result.subject_name)}
                                  </p>

                                  <p className="mt-0.5 text-[10px] text-slate-500">
                                    {display(result.subject_code)}
                                  </p>

                                </td>

                                <td className="px-3 py-3 text-center text-slate-700">
                                  {formatMarks(getMaximumMarks(result))}
                                </td>

                                <td className="px-3 py-3 text-center text-slate-700">
                                  {formatMarks(result.minimum_pass_marks)}
                                </td>

                                <td className="px-3 py-3 text-center font-bold text-[#075e59]">
                                  {status === "ABSENT"
                                    ? "AB"
                                    : formatMarks(getObtainedMarks(result))}
                                </td>

                                <td className="px-3 py-3 text-center">
                                  <StatusBadge status={status} />
                                </td>

                              </tr>

                            );

                          })}

                        </tbody>

                        <tfoot className="border-t border-slate-200 bg-slate-50 font-bold text-slate-900">

                          <tr>
                            <td colSpan={2} className="px-3 py-3">
                              Scored Total
                            </td>

                            <td className="px-3 py-3 text-center">
                              {formatMarks(totals.maximum)}
                            </td>

                            <td className="px-3 py-3 text-center">
                              —
                            </td>

                            <td className="px-3 py-3 text-center text-[#075e59]">
                              {formatMarks(totals.obtained)}
                            </td>

                            <td />
                          </tr>

                        </tfoot>

                      </table>

                    </div>

                  </div>

                );

              })}

              {/* Simple Result Summary */}

              <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs">

                <span className="text-slate-600">
                  Total Marks:{" "}
                  <strong className="text-[#075e59]">
                    {formatMarks(statistics.obtained)}/
                    {formatMarks(statistics.maximum)}
                  </strong>
                </span>

                <span className="text-slate-600">
                  Percentage:{" "}
                  <strong className="text-[#075e59]">
                    {statistics.percentage === null
                      ? "—"
                      : `${statistics.percentage.toFixed(2)}%`}
                  </strong>
                </span>

                <span className="font-semibold text-emerald-700">
                  Passed: {statistics.passed}
                </span>

                <span className="font-semibold text-red-600">
                  Failed: {statistics.failed}
                </span>

                {statistics.absent > 0 && (
                  <span className="font-semibold text-orange-600">
                    Absent: {statistics.absent}
                  </span>
                )}

                {statistics.pending > 0 && (
                  <span className="font-semibold text-amber-700">
                    Pending: {statistics.pending}
                  </span>
                )}

              </div>

              <p className="text-[10px] text-slate-500">
                Percentage is based on selected scored assessments,
                not an official semester grade or GPA.
              </p>

            </div>

          )}

        </section>

        {/* SEPARATE PRINT-ONLY MARKS STATEMENT */}

        <section id="student-marks-print">

          <div className="marks-print-header">

            <h1>MVN JS & RVR COLLEGE</h1>

            <h2>EXAMINATION MARKS STATEMENT</h2>

          </div>

          {/* Student Information */}

          <table className="marks-print-details">

            <tbody>

              <tr>
                <td className="print-label">Student Name</td>
                <td>{studentName}</td>

                <td className="print-label">Registration No.</td>
                <td>{display(student?.registration_number)}</td>
              </tr>

              <tr>
                <td className="print-label">Roll Number</td>
                <td>{display(student?.roll_number)}</td>

                <td className="print-label">Program</td>
                <td>{display(programLabel)}</td>
              </tr>

              <tr>
                <td className="print-label">Department</td>
                <td>{display(departmentLabel)}</td>

                <td className="print-label">Academic Session</td>
                <td>
                  {filters.session === "all"
                    ? "See examination details"
                    : display(
                        sessionOptions.find(
                          (item) => item.value === filters.session
                        )?.label
                      )}
                </td>
              </tr>

            </tbody>

          </table>

          {/* Examination Tables */}

          {resultGroups.map((group) => {

            const totals = group.records.reduce(
              (summary, result) => {

                const status = getResultStatus(result);
                const marks = getObtainedMarks(result);
                const maximum = getMaximumMarks(result);
                const passMarks = numericValue(
                  result.minimum_pass_marks
                );

                if (
                  status !== "PENDING" &&
                  maximum !== null &&
                  maximum > 0 &&
                  (status === "ABSENT" || marks !== null)
                ) {

                  summary.maximum += maximum;

                  summary.obtained +=
                    status === "ABSENT" ? 0 : marks;

                  if (passMarks !== null) {
                    summary.minimum += passMarks;
                  } else {
                    summary.hasMinimum = false;
                  }

                }

                return summary;

              },
              {
                obtained: 0,
                maximum: 0,
                minimum: 0,
                hasMinimum: true,
              }
            );

            return (

              <div
                key={group.key}
                className="marks-print-group"
              >

                <div className="marks-print-group-heading">

                  <h3>
                    {group.semester} — {group.examination}
                  </h3>

                  <p>
                    Academic Session: {group.session}

                    {group.regulation
                      ? ` | Regulation: ${group.regulation}`
                      : ""}
                  </p>

                </div>

                <table className="marks-print-table">

                  <colgroup>
                    <col style={{ width: "7%" }} />
                    <col style={{ width: "43%" }} />
                    <col style={{ width: "12%" }} />
                    <col style={{ width: "12%" }} />
                    <col style={{ width: "14%" }} />
                    <col style={{ width: "12%" }} />
                  </colgroup>

                  <thead>
                    <tr>
                      <th>S.No</th>
                      <th className="print-left">Subject</th>
                      <th>Max Marks</th>
                      <th>Pass Marks</th>
                      <th>Obtained</th>
                      <th>Result</th>
                    </tr>
                  </thead>

                  <tbody>

                    {group.records.map((result, index) => {

                      const status = getResultStatus(result);

                      return (

                        <tr
                          key={
                            result.assessment_id ??
                            result.mark_id ??
                            result.id ??
                            index
                          }
                        >

                          <td>{index + 1}</td>

                          <td className="print-left">

                            <strong>
                              {display(result.subject_name)}
                            </strong>

                            {result.subject_code && (
                              <small className="print-subject-code">
                                {result.subject_code}
                              </small>
                            )}

                          </td>

                          <td>
                            {formatMarks(getMaximumMarks(result))}
                          </td>

                          <td>
                            {formatMarks(result.minimum_pass_marks)}
                          </td>

                          <td>
                            {status === "ABSENT"
                              ? "AB"
                              : formatMarks(getObtainedMarks(result))}
                          </td>

                          <td>{status}</td>

                        </tr>

                      );

                    })}

                  </tbody>

                  <tfoot>
                    <tr>

                      <td
                        colSpan={2}
                        className="print-left"
                      >
                        Scored Total
                      </td>

                      <td>
                        {formatMarks(totals.maximum)}
                      </td>

                      <td>
                        {totals.hasMinimum
                          ? formatMarks(totals.minimum)
                          : "—"}
                      </td>

                      <td>
                        {formatMarks(totals.obtained)}
                      </td>

                      <td>—</td>

                    </tr>
                  </tfoot>

                </table>

              </div>

            );

          })}

          {/* Compact Summary */}

          <table className="marks-print-summary">

            <tbody>

              <tr>

                <td>Total Marks</td>

                <td>
                  <strong>
                    {formatMarks(statistics.obtained)} /{" "}
                    {formatMarks(statistics.maximum)}
                  </strong>
                </td>

                <td>Percentage</td>

                <td>
                  <strong>
                    {statistics.percentage === null
                      ? "—"
                      : `${statistics.percentage.toFixed(2)}%`}
                  </strong>
                </td>

              </tr>

              <tr>

                <td>Passed</td>
                <td>{statistics.passed}</td>

                <td>Failed</td>
                <td>{statistics.failed}</td>

              </tr>

              {(statistics.absent > 0 ||
                statistics.pending > 0) && (

                <tr>
                  <td>Absent</td>
                  <td>{statistics.absent}</td>

                  <td>Pending</td>
                  <td>{statistics.pending}</td>
                </tr>

              )}

            </tbody>

          </table>

          <div className="marks-print-footer">

            <p>
              Computer-generated student portal copy.
            </p>

            <p>
              Percentage is based on selected scored assessments
              and is not an official semester grade or GPA.
            </p>

          </div>

        </section>

        {/* ACADEMIC HISTORY */}

        {/* <section className={`${cardClass} no-print overflow-hidden`}>
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5">
            <BookOpen
              size={16}
              className="text-[#075e59]"
            />

            <h2 className="text-sm font-bold text-slate-900">
              Academic History

              {semesters.length > 0 && (
                <span className="ml-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#075e59]">
                  {semesters.length}
                </span>
              )}
            </h2>
          </div>

          {semesters.length === 0 ? (
            <EmptyState
              title="No Academic History to Display"
              message={
                semestersMessage ||
                "No semester enrollment records are available."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">
                      Semester
                    </th>

                    <th className="px-4 py-2.5 font-semibold">
                      Session
                    </th>

                    <th className="px-4 py-2.5 font-semibold">
                      Regulation
                    </th>

                    <th className="px-4 py-2.5 font-semibold">
                      Enrollment
                    </th>

                    <th className="px-4 py-2.5 font-semibold">
                      Promotion
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {semesters.map((item, index) => (
                    <tr
                      key={
                        item.id ??
                        `${item.semester_id}-${index}`
                      }
                      className="hover:bg-slate-50/60"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">
                        {getSemesterLabel(item)}
                      </td>

                      <td className="px-4 py-3 text-slate-700">
                        {display(
                          item.session_name ||
                            item.academic_session_name ||
                            item.academic_session_id
                        )}
                      </td>

                      <td className="px-4 py-3 text-slate-700">
                        {display(
                          item.regulation_code ||
                            item.regulation_name ||
                            item.regulation_id
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge
                          status={
                            item.enrollment_status
                          }
                        />
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge
                          status={
                            item.promotion_status
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section> */}

        {/* FOOTER */}

        <footer className="no-print flex flex-col items-center justify-center gap-2 py-4 text-center text-[11px] text-slate-500 sm:flex-row sm:gap-3">
  <div className="flex items-center gap-1.5">
    <ShieldCheck size={13} />
    <span>
      MVN JS & RVR COLLEGE — Secure Student Portal
    </span>
  </div>

  <span className="hidden text-slate-300 sm:inline">|</span>

  <span>
    Designed and developed by{" "}
    <a
      href="https://krionatech.com/"
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-[#075e59] hover:text-[#054a46] hover:underline"
    >
      Krionatech
    </a>
  </span>
</footer>
      </div>

      {/* PRINT STYLES */}

      <style jsx global>{`

        /* Hide the marks statement on normal screens */

        #student-marks-print {
          display: none;
        }

        @media print {

          @page {
            size: A4 portrait;
            margin: 12mm;
          }

          html,
          body {
            width: 100% !important;
            height: auto !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            overflow: visible !important;
          }

          /* Hide all dashboard content */

          .student-dashboard > header {
            display: none !important;
          }

          .student-dashboard .dashboard-content
            > :not(#student-marks-print) {
            display: none !important;
          }

          .student-dashboard {
            display: block !important;
            width: 100% !important;
            min-height: 0 !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
          }

          .student-dashboard .dashboard-content {
            display: block !important;
            width: 100% !important;
            max-width: none !important;
            height: auto !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
          }

          /* Show only marks statement */

          #student-marks-print {
            display: block !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
            color: #111111 !important;
            background: #ffffff !important;
            font-family: Arial, Helvetica, sans-serif !important;
            font-size: 10pt !important;
            line-height: 1.4 !important;
            box-sizing: border-box !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          #student-marks-print * {
            box-sizing: border-box !important;
            box-shadow: none !important;
            text-shadow: none !important;
            border-radius: 0 !important;
          }

          /* College Heading */

          .marks-print-header {
            text-align: center;
            border-bottom: 2px solid #075e59;
            padding-bottom: 12px;
            margin-bottom: 16px;
          }

          .marks-print-header h1 {
            font-size: 19pt;
            font-weight: 800;
            color: #075e59;
            margin: 0 0 5px;
            line-height: 1.3;
          }

          .marks-print-header h2 {
            font-size: 11pt;
            font-weight: 700;
            color: #111111;
            letter-spacing: 0.5px;
            margin: 0;
          }

          /* Student Details */

          .marks-print-details {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            margin-bottom: 18px;
            font-size: 9pt;
          }

          .marks-print-details td {
            padding: 8px;
            border: 1px solid #b8b8b8;
            text-align: left;
            vertical-align: middle;
            overflow-wrap: anywhere;
          }

          .marks-print-details td:nth-child(1),
          .marks-print-details td:nth-child(3) {
            width: 20%;
          }

          .marks-print-details td:nth-child(2),
          .marks-print-details td:nth-child(4) {
            width: 30%;
          }

          .marks-print-details .print-label {
            background: #f3f5f5 !important;
            font-weight: 700;
          }

          /* Examination Heading */

          .marks-print-group {
            margin: 0 0 16px;
            break-inside: auto;
            page-break-inside: auto;
          }

          .marks-print-group-heading {
            margin-bottom: 8px;
            text-align: center;
            break-after: avoid;
            page-break-after: avoid;
          }

          .marks-print-group-heading h3 {
            font-size: 11pt;
            font-weight: 700;
            color: #075e59;
            margin: 0 0 3px;
          }

          .marks-print-group-heading p {
            font-size: 8pt;
            color: #444444;
            margin: 0;
          }

          /* Examination Marks Table */

          .marks-print-table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            font-size: 9pt;
            margin: 0;
          }

          .marks-print-table th,
          .marks-print-table td {
            border: 1px solid #aaaaaa;
            padding: 9px 5px;
            text-align: center;
            vertical-align: middle;
            overflow-wrap: anywhere;
          }

          .marks-print-table thead {
            display: table-header-group;
          }

          .marks-print-table thead th {
            background: #075e59 !important;
            color: #ffffff !important;
            font-weight: 700;
            font-size: 8.5pt;
          }

          .marks-print-table .print-left {
            text-align: left;
            padding-left: 8px;
          }

          .marks-print-table tbody tr {
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .marks-print-table tbody tr:nth-child(even) {
            background: #f7f8f8 !important;
          }

          .marks-print-table tfoot {
            display: table-row-group;
          }

          .marks-print-table tfoot td {
            background: #edf2f1 !important;
            font-weight: 700;
          }

          .print-subject-code {
            display: block;
            margin-top: 2px;
            font-size: 8pt;
            color: #555555;
          }

          /* Compact Result Summary */

          .marks-print-summary {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            font-size: 9pt;
            margin-top: 12px;
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .marks-print-summary td {
            border: 1px solid #b8b8b8;
            padding: 8px;
          }

          .marks-print-summary td:nth-child(odd) {
            font-weight: 700;
            background: #f3f5f5 !important;
          }

          /* Simple Footer */

          .marks-print-footer {
            margin-top: 15px;
            padding-top: 8px;
            border-top: 1px solid #cccccc;
            text-align: center;
            font-size: 8pt;
            color: #555555;
            break-inside: avoid;
          }

          .marks-print-footer p {
            margin: 3px 0;
          }

        }

      `}</style>
    </main>
  );
}