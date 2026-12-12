"use client";

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";

import Link from "next/link";

import {
  Users,
  UserCheck,
  UserPlus,
  UserMinus,
  GraduationCap,
  Building2,
  BookOpen,
  ArrowRight,
  RefreshCw,
  CalendarDays,
  Layers3,
  Settings2,
  FileSpreadsheet,
  FileCheck2,
  ClipboardList,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Loader2,
  LayoutDashboard,
  ChevronRight,
  TrendingUp,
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

const API = `${API_BASE}/api`;

const PRIMARY = "#075e59";

// ==========================================
// HELPERS
// ==========================================

function isActive(item) {
  if (
    item.is_active !== undefined &&
    item.is_active !== null
  ) {
    return Number(item.is_active) === 1;
  }

  return (
    String(item.status || "").toUpperCase() ===
    "ACTIVE"
  );
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

function getStudentName(student) {
  return (
    student.full_name ||
    `${student.first_name || ""} ${
      student.last_name || ""
    }`.trim() ||
    student.name ||
    "Unknown Student"
  );
}

function getDepartmentName(student) {
  return (
    student.department_name ||
    student.department?.name ||
    student.dept ||
    "Unassigned"
  );
}

function getProgramName(student) {
  return (
    student.program_name ||
    student.program?.program_name ||
    "Unassigned"
  );
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((item) => item.charAt(0))
    .join("")
    .toUpperCase();
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ==========================================
// AUTHENTICATED API REQUEST
// ==========================================

async function request(path, signal) {
  const token = localStorage.getItem("admin_token");

  if (!token) {
    throw new Error(
      "Admin session expired. Please log in again."
    );
  }

  const response = await fetch(`${API}${path}`, {
    method: "GET",

    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },

    cache: "no-store",
    signal,
  });

  const result = await response
    .json()
    .catch(() => ({}));

  if (!response.ok || result.success !== true) {
    throw new Error(
      result.message ||
        `Request failed (${response.status})`
    );
  }

  return result;
}

// ==========================================
// EXTRACT STUDENT API RESPONSE
// ==========================================

function extractStudents(response) {
  const data = response.data;

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.students)) {
    return data.students;
  }

  if (Array.isArray(response.students)) {
    return response.students;
  }

  if (Array.isArray(data?.rows)) {
    return data.rows;
  }

  throw new Error(
    "Unexpected student API response format."
  );
}

// ==========================================
// LOAD ALL STUDENT PAGES
// ==========================================

async function loadAllStudents(signal) {
  const allStudents = [];
  const seenIds = new Set();

  const limit = 100;
  const maxPages = 500;

  for (let page = 1; page <= maxPages; page++) {
    const response = await request(
      `/students?page=${page}&limit=${limit}`,
      signal
    );

    const rows = extractStudents(response);

    const pagination =
      response.pagination ||
      response.data?.pagination ||
      {};

    if (!rows.length) {
      return allStudents;
    }

    let newRecords = 0;

    for (const student of rows) {
      const id = student.id || student.student_id;

      if (id == null) {
        throw new Error(
          "Student record is missing its ID."
        );
      }

      const key = String(id);

      if (!seenIds.has(key)) {
        seenIds.add(key);
        allStudents.push(student);
        newRecords++;
      }
    }

    if (!newRecords) {
      throw new Error(
        "Student pagination returned duplicate records."
      );
    }

    const totalPages = Number(
      pagination.totalPages ||
        pagination.total_pages ||
        0
    );

    const total = Number(
      pagination.total ||
        pagination.totalStudents ||
        pagination.totalItems ||
        0
    );

    if (totalPages && page >= totalPages) {
      return allStudents;
    }

    if (total && allStudents.length >= total) {
      return allStudents;
    }

    if (
      !totalPages &&
      !total &&
      rows.length <
        Number(pagination.limit || limit)
    ) {
      return allStudents;
    }
  }

  throw new Error(
    "Student pagination limit exceeded."
  );
}

// ==========================================
// STAT CARD
// ==========================================

function StatCard({
  label,
  value,
  icon: Icon,
  description,
  href,
}) {
  const content = (
    <div className="group relative h-full overflow-hidden rounded-2xl border border-[#075e59]/10 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#075e59]/25 hover:shadow-lg hover:shadow-[#075e59]/5">

      <div className="flex items-start justify-between gap-3">

        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            {label}
          </p>

          <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#075e59] sm:text-4xl">
            {value}
          </p>
        </div>

        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#075e59]/10 text-[#075e59] transition-all duration-300 group-hover:bg-[#075e59] group-hover:text-white">
          <Icon size={23} strokeWidth={1.8} />
        </div>

      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-xs leading-5 text-slate-500">
          {description}
        </p>

        {href && (
          <ChevronRight
            size={16}
            className="shrink-0 text-[#075e59] transition-transform group-hover:translate-x-1"
          />
        )}
      </div>

      <div className="pointer-events-none absolute -bottom-10 -right-10 h-28 w-28 rounded-full bg-[#075e59]/5 blur-2xl" />

    </div>
  );

  return href ? (
    <Link href={href} className="block min-w-0">
      {content}
    </Link>
  ) : (
    content
  );
}

// ==========================================
// SECTION HEADER
// ==========================================

function SectionHeader({
  icon: Icon,
  title,
  description,
  action,
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">

      <div className="flex items-start gap-3">

        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#075e59]/10 text-[#075e59]">
          <Icon size={20} />
        </div>

        <div>
          <h2 className="text-base font-extrabold text-[#075e59] sm:text-lg">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {description}
            </p>
          )}
        </div>

      </div>

      {action}

    </div>
  );
}

// ==========================================
// EMPTY STATE
// ==========================================

function EmptyState({ message }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center px-4 py-8 text-center">
      <BookOpen
        size={32}
        className="text-slate-300"
      />

      <p className="mt-3 text-sm text-slate-500">
        {message}
      </p>
    </div>
  );
}

// ==========================================
// QUICK ACTION CARD
// ==========================================

function QuickAction({
  title,
  description,
  href,
  icon: Icon,
}) {
  return (
    <Link
      href={href}
      className="group flex min-w-0 items-center gap-3 rounded-xl border border-[#075e59]/10 bg-[#f5f1e7]/60 p-3.5 transition-all duration-200 hover:border-[#075e59] hover:bg-[#075e59] hover:shadow-md"
    >

      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-white text-[#075e59] transition-colors group-hover:bg-white/15 group-hover:text-white">
        <Icon size={21} />
      </div>

      <div className="min-w-0 flex-1">

        <p className="text-sm font-bold text-[#075e59] group-hover:text-white">
          {title}
        </p>

        <p className="mt-1 text-[11px] leading-4 text-slate-500 group-hover:text-white/75">
          {description}
        </p>

      </div>

      <ArrowRight
        size={16}
        className="shrink-0 text-[#075e59] transition-transform group-hover:translate-x-1 group-hover:text-white"
      />

    </Link>
  );
}

// ==========================================
// QUICK ACTIONS CONFIGURATION
// ==========================================

const QUICK_ACTIONS = [
  {
    title: "Add Students",
    description: "Register individual or bulk students",
    href: "/add-students",
    icon: UserPlus,
  },
  {
    title: "Manage Students",
    description: "View and update student records",
    href: "/students",
    icon: Users,
  },
  {
    title: "Academic Setup",
    description: "Manage academic configuration",
    href: "/academics/regulations",
    icon: Settings2,
  },
  {
    title: "Assessment Configuration",
    description: "Configure examinations and marks",
    href: "/examinations/assessments",
    icon: ClipboardList,
  },
  {
    title: "Bulk Marks Upload",
    description: "Upload examination marks using Excel",
    href: "/examinations/bulk-upload",
    icon: FileSpreadsheet,
  },
  {
    title: "Publish Results",
    description: "Review and publish student results",
    href: "/examinations/publication",
    icon: FileCheck2,
  },
  {
    title: "Enrollment & Promotion",
    description: "Promote students to the next semester",
    href: "/academics/enrollment",
    icon: GraduationCap,
  },
];

// ==========================================
// MAIN DASHBOARD
// ==========================================

export default function DashboardOverview({
  students: initialStudents = [],
}) {
  const [students, setStudents] = useState(
    Array.isArray(initialStudents)
      ? initialStudents
      : []
  );

  const [master, setMaster] = useState({
    departments: [],
    programs: [],
    sessions: [],
    semesters: [],
    sections: [],
    regulations: [],
    examTypes: [],
  });

  const [assessments, setAssessments] = useState([]);

  const [loading, setLoading] = useState(true);

  const [errors, setErrors] = useState([]);

  const [loaded, setLoaded] = useState({
    students: false,
    master: false,
    assessments: false,
  });

  const [lastUpdated, setLastUpdated] =
    useState(null);

  const [refreshKey, setRefreshKey] = useState(0);

  // ========================================
  // LOAD DASHBOARD DATA
  // ========================================

  const loadDashboard = useCallback(
    async (signal) => {
      setLoading(true);
      setErrors([]);

      const results = await Promise.allSettled([
        loadAllStudents(signal),

        request(
          "/academics/admin/master-data",
          signal
        ),

        request(
          "/academics/admin/assessments",
          signal
        ),
      ]);

      if (signal.aborted) return;

      const [
        studentResult,
        masterResult,
        assessmentResult,
      ] = results;

      const nextErrors = [];

      const nextLoaded = {
        students: false,
        master: false,
        assessments: false,
      };

      // STUDENTS

      if (studentResult.status === "fulfilled") {
        setStudents(studentResult.value);
        nextLoaded.students = true;
      } else {
        nextErrors.push(
          `Students: ${studentResult.reason?.message ||
            "Unable to load students"}`
        );
      }

      // MASTER DATA

      if (masterResult.status === "fulfilled") {
        const data = masterResult.value.data || {};

        setMaster({
          departments: data.departments || [],

          programs: data.programs || [],

          sessions:
            data.sessions ||
            data.academicSessions ||
            [],

          semesters: data.semesters || [],

          sections: data.sections || [],

          regulations: data.regulations || [],

          examTypes:
            data.examTypes ||
            data.exam_types ||
            [],
        });

        nextLoaded.master = true;
      } else {
        nextErrors.push(
          `Academic setup: ${masterResult.reason?.message ||
            "Unable to load academic data"}`
        );
      }

      // ASSESSMENTS

      if (
        assessmentResult.status === "fulfilled"
      ) {
        const payload = assessmentResult.value;

        const rows = Array.isArray(payload.data)
          ? payload.data
          : payload.data?.assessments ||
            payload.assessments;

        if (Array.isArray(rows)) {
          setAssessments(rows);
          nextLoaded.assessments = true;
        } else {
          nextErrors.push(
            "Unexpected assessment response format."
          );
        }
      } else {
        nextErrors.push(
          `Assessments: ${assessmentResult.reason?.message ||
            "Unable to load assessments"}`
        );
      }

      setLoaded(nextLoaded);
      setErrors(nextErrors);

      if (nextErrors.length === 0) {
        setLastUpdated(new Date());
      }

      setLoading(false);
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();

    loadDashboard(controller.signal);

    return () => controller.abort();
  }, [loadDashboard, refreshKey]);

  // ========================================
  // STUDENT STATISTICS
  // ========================================

  const activeStudents = useMemo(
    () => students.filter(isActive),
    [students]
  );

  const activeDepartments = useMemo(
    () => master.departments.filter(isActive),
    [master.departments]
  );

  const activePrograms = useMemo(
    () => master.programs.filter(isActive),
    [master.programs]
  );

  const activeSessions = useMemo(
    () => master.sessions.filter(isActive),
    [master.sessions]
  );

  const activeSections = useMemo(
    () => master.sections.filter(isActive),
    [master.sections]
  );

  // ========================================
  // DEPARTMENT DISTRIBUTION
  // ========================================

  const byDepartment = useMemo(() => {
    const groups = new Map();

    master.departments.forEach((department) => {
      const name =
        department.name ||
        department.department_name;

      if (name) {
        groups.set(name, 0);
      }
    });

    students.forEach((student) => {
      const name = getDepartmentName(student);

      groups.set(
        name,
        (groups.get(name) || 0) + 1
      );
    });

    return Array.from(
      groups,
      ([name, count]) => ({
        name,
        count,
      })
    ).sort(
      (a, b) =>
        b.count - a.count ||
        a.name.localeCompare(b.name)
    );
  }, [students, master.departments]);

  // ========================================
  // DEGREE PROGRAM DISTRIBUTION
  // ========================================

  const byProgram = useMemo(() => {
    const groups = new Map();

    const programNames = new Map(
      master.programs.map((program) => [
        String(program.id),
        program.program_name,
      ])
    );

    master.programs.forEach((program) => {
      if (program.program_name) {
        groups.set(program.program_name, 0);
      }
    });

    students.forEach((student) => {
      const name =
        programNames.get(
          String(student.program_id)
        ) || getProgramName(student);

      groups.set(
        name,
        (groups.get(name) || 0) + 1
      );
    });

    return Array.from(
      groups,
      ([name, count]) => ({
        name,
        count,
      })
    ).sort((a, b) => b.count - a.count);
  }, [students, master.programs]);

  // ========================================
  // YEAR-WISE STUDENT DISTRIBUTION
  // ========================================

  const byYear = useMemo(() => {
    const groups = new Map();

    master.semesters.forEach((semester) => {
      const year = Number(semester.year_number);

      if (year > 0) {
        groups.set(year, 0);
      }
    });

    students.forEach((student) => {
      const year = Number(student.current_year);

      if (year > 0) {
        groups.set(
          year,
          (groups.get(year) || 0) + 1
        );
      }
    });

    return Array.from(
      groups,
      ([year, count]) => ({
        year,
        count,
      })
    ).sort((a, b) => a.year - b.year);
  }, [students, master.semesters]);

  const maxYearCount = Math.max(
    1,
    ...byYear.map((item) => item.count)
  );

  // ========================================
  // EXAMINATION STATISTICS
  // ========================================

  const activeAssessments = useMemo(
    () =>
      assessments.filter(
        (item) =>
          item.is_active == null ||
          Number(item.is_active) === 1
      ),
    [assessments]
  );

  const publishedAssessments = useMemo(
    () =>
      activeAssessments.filter(
        (item) =>
          String(
            item.publication_status || ""
          ).toUpperCase() === "PUBLISHED"
      ),
    [activeAssessments]
  );

  const draftAssessments = useMemo(
    () =>
      activeAssessments.filter(
        (item) =>
          String(
            item.publication_status || ""
          ).toUpperCase() === "DRAFT"
      ),
    [activeAssessments]
  );

  const publicationPercentage =
    activeAssessments.length > 0
      ? Math.round(
          (publishedAssessments.length /
            activeAssessments.length) *
            100
        )
      : 0;

  // ========================================
  // RECENT STUDENTS
  // ========================================

  const recentStudents = useMemo(() => {
    return [...students]
      .sort((a, b) => {
        const dateA = new Date(
          a.created_at || a.admission_date || 0
        ).getTime();

        const dateB = new Date(
          b.created_at || b.admission_date || 0
        ).getTime();

        return (
          (dateB || 0) - (dateA || 0) ||
          Number(b.id || b.student_id || 0) -
            Number(a.id || a.student_id || 0)
        );
      })
      .slice(0, 5);
  }, [students]);

  // ========================================
  // STAT CARDS
  // ========================================

  const stats = [
    {
      label: "Total Students",

      value: loaded.students
        ? formatNumber(students.length)
        : "—",

      icon: Users,
      description: "Registered student records",
      href: "/students",
    },
    {
      label: "Active Students",

      value: loaded.students
        ? formatNumber(activeStudents.length)
        : "—",

      icon: UserCheck,
      description: "Currently active students",
      href: "/students",
    },
    {
      label: "Departments",

      value: loaded.master
        ? formatNumber(
            activeDepartments.length ||
              byDepartment.filter(
                (item) =>
                  item.name !== "Unassigned"
              ).length
          )
        : "—",

      icon: Building2,
      description: "Academic departments",
      href: "/academics/regulations",
    },
    {
      label: "Degree Programs",

      value: loaded.master
        ? formatNumber(activePrograms.length)
        : "—",

      icon: GraduationCap,
      description: "Active degree programs",
      href: "/academics/regulations",
    },
  ];

  // ========================================
  // ACADEMIC SUMMARY
  // ========================================

  const academicSummary = [
    {
      label: "Academic Sessions",
      value: activeSessions.length,
      icon: CalendarDays,
    },
    {
      label: "Student Sections",
      value: activeSections.length,
      icon: Users,
    },
    {
      label: "Semesters",
      value: master.semesters.filter(isActive)
        .length,
      icon: Layers3,
    },
    {
      label: "Regulations",
      value: master.regulations.filter(isActive)
        .length,
      icon: BookOpen,
    },
    {
      label: "Examination Types",
      value: master.examTypes.filter(isActive)
        .length,
      icon: ClipboardList,
    },
  ];

  // ========================================
  // PAGE RENDER
  // ========================================

  return (
    <main className="min-w-0 space-y-5 pb-10 selection:bg-[#075e59] selection:text-white sm:space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-500">
            <span>Administration</span>

            <ChevronRight size={13} />

            <span className="text-[#075e59]">
              Dashboard
            </span>
          </div>

          <div className="flex items-center gap-3">

            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#075e59] text-white">
              <LayoutDashboard size={24} />
            </div>

            <div>

              <h1 className="text-2xl font-extrabold tracking-tight text-[#075e59] sm:text-3xl">
                Dashboard Overview
              </h1>

              <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
                Monitor your college academic activities.
              </p>

            </div>

          </div>

        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() =>
            setRefreshKey((value) => value + 1)
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#075e59]/15 bg-white px-4 py-2.5 text-sm font-bold text-[#075e59] transition hover:bg-[#075e59] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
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

      {errors.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <div className="flex items-center gap-2 font-bold">
            <AlertCircle size={18} />

            Some dashboard data could not be loaded.
          </div>

          <div className="mt-2 space-y-1 pl-6 text-xs">
            {errors.map((error, index) => (
              <p key={index}>{error}</p>
            ))}
          </div>
        </div>
      )}

      {/* WELCOME BANNER */}

      <section className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-[#043b38] via-[#075e59] to-[#08756e] p-5 text-white shadow-sm sm:p-8">

        {/* BACKGROUND DECORATIONS */}

        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border-[40px] border-white/5" />

        <div className="pointer-events-none absolute -bottom-32 right-32 h-64 w-64 rounded-full bg-white/5" />

        <div className="pointer-events-none absolute right-10 top-1/2 hidden -translate-y-1/2 text-white/[0.08] lg:block">
          <GraduationCap
            size={180}
            strokeWidth={1}
          />
        </div>

        <div className="relative z-10 max-w-2xl">

          <div className="mb-4 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-white/90">
            <GraduationCap size={15} />

            MVN Degree College
          </div>

          <h2 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
            Welcome back, Administrator!
          </h2>

          <p className="mt-3 max-w-xl text-xs leading-6 text-white/75 sm:text-sm">
            Manage your students, academic structure,
            examinations and student promotions from
            one centralized dashboard.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">

            <Link
              href="/students"
              className="inline-flex items-center gap-2 rounded-lg bg-[#f5f1e7] px-4 py-2.5 text-xs font-bold text-[#075e59] transition hover:bg-white sm:text-sm"
            >
              <Users size={16} />

              Manage Students

              <ArrowRight size={15} />
            </Link>

            <Link
              href="/academics/regulations"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20 sm:text-sm"
            >
              <Settings2 size={16} />

              Academic Setup
            </Link>

          </div>

        </div>

      </section>

      {/* LOADING STATUS */}

      {loading && (
        <div className="flex items-center gap-2 rounded-xl border border-[#075e59]/10 bg-white px-4 py-3 text-xs font-semibold text-[#075e59]">
          <Loader2
            size={17}
            className="animate-spin"
          />

          Loading latest dashboard information...
        </div>
      )}

      {/* MAIN STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {stats.map((stat) => (
          <StatCard
            key={stat.label}
            {...stat}
          />
        ))}

      </div>

      {/* STUDENT DISTRIBUTION */}

      <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-2">

        {/* DEPARTMENT CHART */}

        <section className="min-w-0 rounded-2xl border border-[#075e59]/10 bg-white p-5 shadow-sm sm:p-6">

          <SectionHeader
            icon={Building2}
            title="Students by Department"
            description="Department-wise student distribution"
          />

          {!loaded.students ? (
            <EmptyState message="Student data is unavailable." />
          ) : byDepartment.length === 0 ? (
            <EmptyState message="No departments found." />
          ) : (
            <div className="mt-6 max-h-[350px] space-y-5 overflow-y-auto pr-1">

              {byDepartment.map(
                ({ name, count }) => {
                  const percentage =
                    students.length > 0
                      ? (count /
                          students.length) *
                        100
                      : 0;

                  return (
                    <div
                      key={name}
                      className="group"
                    >

                      <div className="mb-2 flex items-center justify-between gap-3">

                        <span className="min-w-0 text-sm font-semibold text-slate-600">
                          {name}
                        </span>

                        <div className="flex shrink-0 items-center gap-2">

                          <span className="text-[11px] font-medium text-slate-400">
                            {percentage.toFixed(1)}%
                          </span>

                          <span className="min-w-8 rounded-md bg-[#075e59]/10 px-2 py-1 text-center text-xs font-bold text-[#075e59]">
                            {formatNumber(count)}
                          </span>

                        </div>

                      </div>

                      <div className="h-2.5 overflow-hidden rounded-full bg-[#f5f1e7]">

                        <div
                          className="h-full rounded-full bg-[#075e59] transition-all duration-700 ease-out"
                          style={{
                            width: `${percentage}%`,
                          }}
                        />

                      </div>

                    </div>
                  );
                }
              )}

            </div>
          )}

        </section>

        {/* YEAR-WISE CHART */}

        <section className="min-w-0 rounded-2xl border border-[#075e59]/10 bg-white p-5 shadow-sm sm:p-6">

          <SectionHeader
            icon={TrendingUp}
            title="Year-wise Students"
            description="Student distribution by current academic year"
          />

          {!loaded.students ? (
            <EmptyState message="Student data is unavailable." />
          ) : byYear.length === 0 ? (
            <EmptyState message="No academic year data available." />
          ) : (
            <div className="mt-6">

              <div className="relative flex h-56 items-end justify-around gap-3 border-b border-slate-200 px-2 sm:gap-5">

                {/* CHART GRID LINES */}

                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-1">
                  {[0, 1, 2, 3, 4].map(
                    (line) => (
                      <div
                        key={line}
                        className="border-t border-dashed border-slate-100"
                      />
                    )
                  )}
                </div>

                {byYear.map(
                  ({ year, count }) => (
                    <div
                      key={year}
                      className="relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                    >

                      <span className="mb-2 text-xs font-extrabold text-[#075e59] sm:text-sm">
                        {formatNumber(count)}
                      </span>

                      <div
                        title={`Year ${year}: ${count} students`}
                        className="w-full max-w-16 rounded-t-lg bg-gradient-to-t from-[#075e59] to-[#15938a] transition-all duration-700 hover:opacity-80"
                        style={{
                          height:
                            count > 0
                              ? `${
                                  (count /
                                    maxYearCount) *
                                  82
                                }%`
                              : "2px",
                        }}
                      />

                    </div>
                  )
                )}

              </div>

              <div className="mt-3 flex justify-around gap-3 px-2 sm:gap-5">

                {byYear.map(({ year }) => (
                  <span
                    key={year}
                    className="flex-1 text-center text-xs font-bold text-slate-500"
                  >
                    Year {year}
                  </span>
                ))}

              </div>

              <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500">

                <span className="h-2.5 w-2.5 rounded-sm bg-[#075e59]" />

                Student count

              </div>

            </div>
          )}

        </section>

      </div>

      {/* PROGRAMS AND ACADEMIC OVERVIEW */}

      <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-5">

        {/* DEGREE PROGRAMS */}

        <section className="min-w-0 rounded-2xl border border-[#075e59]/10 bg-white p-5 shadow-sm sm:p-6 xl:col-span-3">

          <SectionHeader
            icon={GraduationCap}
            title="Degree Program Overview"
            description="Student enrollment across degree programs"
            action={
              <Link
                href="/academics/regulations"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#075e59] hover:underline"
              >
                View Setup

                <ChevronRight size={14} />
              </Link>
            }
          />

          {!loaded.students ? (
            <EmptyState message="Student data is unavailable." />
          ) : byProgram.length === 0 ? (
            <EmptyState message="No degree programs found." />
          ) : (
            <div className="mt-5 divide-y divide-slate-100">

              {byProgram.map(
                ({ name, count }) => (
                  <div
                    key={name}
                    className="flex items-center gap-3 py-3.5"
                  >

                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f5f1e7] text-[#075e59]">
                      <GraduationCap size={20} />
                    </div>

                    <div className="min-w-0 flex-1">

                      <p className="text-sm font-bold text-slate-700">
                        {name}
                      </p>

                      <p className="mt-1 text-[11px] text-slate-400">
                        Registered students
                      </p>

                    </div>

                    <div className="text-right">

                      <p className="text-lg font-extrabold text-[#075e59]">
                        {formatNumber(count)}
                      </p>

                      <p className="text-[10px] text-slate-400">
                        Students
                      </p>

                    </div>

                  </div>
                )
              )}

            </div>
          )}

        </section>

        {/* ACADEMIC SUMMARY */}

        <section className="min-w-0 rounded-2xl border border-[#075e59]/10 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">

          <SectionHeader
            icon={BookOpen}
            title="Academic Overview"
            description="Current academic configuration"
          />

          <div className="mt-5 space-y-3">

            {academicSummary.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#075e59]/5 bg-[#f5f1e7]/50 px-3 py-3"
                >

                  <div className="flex items-center gap-3">

                    <Icon
                      size={18}
                      className="shrink-0 text-[#075e59]"
                    />

                    <span className="text-xs font-semibold text-slate-600 sm:text-sm">
                      {item.label}
                    </span>

                  </div>

                  <span className="rounded-lg bg-white px-3 py-1.5 text-sm font-extrabold text-[#075e59]">
                    {loaded.master
                      ? formatNumber(item.value)
                      : "—"}
                  </span>

                </div>
              );
            })}

          </div>

        </section>

      </div>

      {/* EXAMINATION OVERVIEW */}

      <section className="rounded-2xl border border-[#075e59]/10 bg-white p-5 shadow-sm sm:p-6">

        <SectionHeader
          icon={ClipboardList}
          title="Examination Overview"
          description="Track configured assessments and publication status"
          action={
            <Link
              href="/examinations/assessments"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#075e59] hover:underline"
            >
              View Assessments

              <ChevronRight size={14} />
            </Link>
          }
        />

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">

          {/* TOTAL */}

          <div className="rounded-xl border border-[#075e59]/10 bg-[#075e59]/5 p-4">

            <div className="flex items-center justify-between gap-3">

              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Total Assessments
              </p>

              <ClipboardList
                size={20}
                className="text-[#075e59]"
              />

            </div>

            <p className="mt-3 text-3xl font-extrabold text-[#075e59]">
              {loaded.assessments
                ? formatNumber(
                    activeAssessments.length
                  )
                : "—"}
            </p>

            <p className="mt-2 text-xs text-slate-500">
              Active configured assessments
            </p>

          </div>

          {/* DRAFT */}

          <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-4">

            <div className="flex items-center justify-between gap-3">

              <p className="text-xs font-bold uppercase tracking-wide text-amber-700">
                Draft Assessments
              </p>

              <Clock3
                size={20}
                className="text-amber-600"
              />

            </div>

            <p className="mt-3 text-3xl font-extrabold text-amber-700">
              {loaded.assessments
                ? formatNumber(
                    draftAssessments.length
                  )
                : "—"}
            </p>

            <p className="mt-2 text-xs text-amber-700/80">
              Awaiting marks or publication
            </p>

          </div>

          {/* PUBLISHED */}

          <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">

            <div className="flex items-center justify-between gap-3">

              <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                Published Assessments
              </p>

              <CheckCircle2
                size={20}
                className="text-emerald-600"
              />

            </div>

            <p className="mt-3 text-3xl font-extrabold text-emerald-700">
              {loaded.assessments
                ? formatNumber(
                    publishedAssessments.length
                  )
                : "—"}
            </p>

            <p className="mt-2 text-xs text-emerald-700/80">
              Published examination results
            </p>

          </div>

        </div>

        {loaded.assessments && (
          <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 p-4">

            <div className="mb-3 flex items-center justify-between gap-3">

              <span className="text-xs font-bold text-slate-600">
                Assessment Publication Progress
              </span>

              <span className="text-sm font-extrabold text-[#075e59]">
                {publicationPercentage}%
              </span>

            </div>

            <div className="h-3 overflow-hidden rounded-full bg-slate-200">

              <div
                className="h-full rounded-full bg-[#075e59] transition-all duration-700"
                style={{
                  width: `${publicationPercentage}%`,
                }}
              />

            </div>

            <p className="mt-2 text-[11px] text-slate-500">
              {publishedAssessments.length} of{" "}
              {activeAssessments.length} active
              assessments published.
            </p>

          </div>
        )}

      </section>

      {/* QUICK ACTIONS */}

      <section className="rounded-2xl border border-[#075e59]/10 bg-white p-5 shadow-sm sm:p-6">

        <SectionHeader
          icon={LayoutDashboard}
          title="Quick Actions"
          description="Quickly access frequently used administration modules"
        />

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">

          {QUICK_ACTIONS.map((action) => (
            <QuickAction
              key={action.href}
              {...action}
            />
          ))}

        </div>

      </section>

      {/* RECENT STUDENTS */}

      <section className="overflow-hidden rounded-2xl border border-[#075e59]/10 bg-white shadow-sm">

        <div className="border-b border-slate-100 p-5 sm:p-6">

          <SectionHeader
            icon={Users}
            title="Recent Students"
            description="Recently registered student records"
            action={
              <Link
                href="/students"
                className="inline-flex items-center gap-2 rounded-lg bg-[#075e59]/10 px-3 py-2 text-xs font-bold text-[#075e59] transition hover:bg-[#075e59] hover:text-white"
              >
                View All

                <ArrowRight size={14} />
              </Link>
            }
          />

        </div>

        {!loaded.students ? (
          <EmptyState message="Student data is unavailable." />
        ) : recentStudents.length === 0 ? (
          <EmptyState message="No student records found." />
        ) : (
          <>

            {/* DESKTOP TABLE */}

            <div className="hidden overflow-x-auto lg:block">

              <table className="w-full whitespace-nowrap text-left text-sm">

                <thead className="bg-slate-50 text-xs font-bold text-slate-500">

                  <tr>
                    <th className="px-5 py-3.5">
                      Student Name
                    </th>

                    <th className="px-5 py-3.5">
                      Roll Number
                    </th>

                    <th className="px-5 py-3.5">
                      Department
                    </th>

                    <th className="px-5 py-3.5">
                      Academic Level
                    </th>

                    <th className="px-5 py-3.5">
                      Admission Date
                    </th>

                    <th className="px-5 py-3.5">
                      Status
                    </th>
                  </tr>

                </thead>

                <tbody className="divide-y divide-slate-100">

                  {recentStudents.map((student) => {
                    const name =
                      getStudentName(student);

                    const active = isActive(student);

                    return (
                      <tr
                        key={
                          student.id ||
                          student.student_id
                        }
                        className="transition hover:bg-[#075e59]/[0.025]"
                      >

                        <td className="px-5 py-4">

                          <div className="flex items-center gap-3">

                            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#075e59]/10 text-xs font-extrabold text-[#075e59]">
                              {getInitials(name)}
                            </div>

                            <div>

                              <p className="font-bold text-slate-800">
                                {name}
                              </p>

                              <p className="mt-1 text-[11px] text-slate-500">
                                {student.registration_number ||
                                  "—"}
                              </p>

                            </div>

                          </div>

                        </td>

                        <td className="px-5 py-4 text-xs font-medium text-slate-600">
                          {student.roll_number ||
                            "—"}
                        </td>

                        <td className="px-5 py-4 text-xs font-medium text-slate-600">
                          {getDepartmentName(student)}
                        </td>

                        <td className="px-5 py-4">

                          <p className="text-xs font-bold text-slate-700">
                            Year{" "}
                            {student.current_year ||
                              "—"}
                          </p>

                          <p className="mt-1 text-[11px] text-slate-500">
                            Semester{" "}
                            {student.current_semester ||
                              "—"}
                          </p>

                        </td>

                        <td className="px-5 py-4 text-xs text-slate-600">
                          {formatDate(
                            student.admission_date
                          )}
                        </td>

                        <td className="px-5 py-4">

                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-bold ${
                              active
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                active
                                  ? "bg-emerald-500"
                                  : "bg-slate-400"
                              }`}
                            />

                            {active
                              ? "Active"
                              : "Inactive"}
                          </span>

                        </td>

                      </tr>
                    );
                  })}

                </tbody>

              </table>

            </div>

            {/* MOBILE VIEW */}

            <div className="divide-y divide-slate-100 lg:hidden">

              {recentStudents.map((student) => {
                const name =
                  getStudentName(student);

                const active = isActive(student);

                return (
                  <div
                    key={
                      student.id ||
                      student.student_id
                    }
                    className="space-y-3 p-4"
                  >

                    <div className="flex items-center gap-3">

                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#075e59]/10 text-sm font-extrabold text-[#075e59]">
                        {getInitials(name)}
                      </div>

                      <div className="min-w-0 flex-1">

                        <p className="text-sm font-bold text-slate-800">
                          {name}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {student.roll_number ||
                            "—"}
                        </p>

                      </div>

                      <span
                        className={`rounded-md px-2 py-1 text-[10px] font-bold ${
                          active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {active
                          ? "Active"
                          : "Inactive"}
                      </span>

                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">

                      <div>

                        <p className="text-slate-400">
                          Department
                        </p>

                        <p className="mt-1 font-semibold text-slate-700">
                          {getDepartmentName(student)}
                        </p>

                      </div>

                      <div>

                        <p className="text-slate-400">
                          Academic Level
                        </p>

                        <p className="mt-1 font-semibold text-slate-700">
                          Year{" "}
                          {student.current_year ||
                            "—"}
                          , Semester{" "}
                          {student.current_semester ||
                            "—"}
                        </p>

                      </div>

                      <div>

                        <p className="text-slate-400">
                          Registration Number
                        </p>

                        <p className="mt-1 break-all font-semibold text-slate-700">
                          {student.registration_number ||
                            "—"}
                        </p>

                      </div>

                      <div>

                        <p className="text-slate-400">
                          Admission Date
                        </p>

                        <p className="mt-1 font-semibold text-slate-700">
                          {formatDate(
                            student.admission_date
                          )}
                        </p>

                      </div>

                    </div>

                  </div>
                );
              })}

            </div>

          </>
        )}

      </section>

      {/* DASHBOARD FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#075e59]/10 pt-4">

        <div className="flex items-center gap-2 text-xs text-slate-500">

          {loading ? (
            <Loader2
              size={14}
              className="animate-spin text-[#075e59]"
            />
          ) : errors.length > 0 ? (
            <AlertCircle
              size={14}
              className="text-amber-600"
            />
          ) : (
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
          )}

          {loading
            ? "Updating dashboard"
            : errors.length > 0
            ? "Some data is unavailable"
            : "Dashboard data loaded"}

        </div>

        <p className="text-[11px] text-slate-400">

          {lastUpdated
            ? `Last updated: ${lastUpdated.toLocaleString(
                "en-IN"
              )}`
            : "MVN Degree College Management Portal"}

        </p>

      </div>

    </main>
  );
}