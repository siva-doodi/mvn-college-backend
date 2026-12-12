"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import {
  Plus,
  Pencil,
  RotateCcw,
  UserRound,
  Search,
  RefreshCw,
  GraduationCap,
  BookOpen,
  CalendarDays,
  Users,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import useStudents from "@/hooks/students/useStudents";
import EditStudentModal from "@/components/students/EditStudentModal";
import {
  getStudentImageUrl,
} from "@/services/students/studentService";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const ACADEMIC_API = `${API_BASE}/api/academics/admin`;

function getAdminToken() {
  if (typeof window === "undefined") return "";

  return localStorage.getItem("admin_token") || "";
}

async function getAcademicStudents() {
  const token = getAdminToken();

  if (!token) {
    throw new Error("Admin login token not found.");
  }

  const response = await fetch(
    `${ACADEMIC_API}/enrollments`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }
  );

  const result = await response.json().catch(() => ({}));

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || "Unable to load academic enrollment."
    );
  }

  return Array.isArray(result.data)
    ? result.data
    : result.data?.students || [];
}

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2">
      <Icon
        size={15}
        className="mt-0.5 shrink-0 text-[#075e59]"
      />

      <div className="min-w-0">
        <p className="text-[11px] font-medium text-slate-500">
          {label}
        </p>

        <p className="break-words text-xs font-bold text-slate-800">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function EnrollmentBadge({ status }) {
  const normalized = String(status || "NOT ENROLLED")
    .toUpperCase();

  const className =
    normalized === "ENROLLED"
      ? "bg-emerald-50 text-emerald-700"
      : "bg-amber-50 text-amber-700";

  return (
    <span
      className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-bold ${className}`}
    >
      {normalized}
    </span>
  );
}

function StudentAvatar({
  student,
  className = "h-10 w-10",
}) {
  const imageUrl = getStudentImageUrl(
    student.profile_image ||
    student.user?.profile_image
  );

  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  const initials = [
    student.first_name,
    student.last_name,
  ]
    .filter(Boolean)
    .map((name) =>
      name.trim().charAt(0).toUpperCase()
    )
    .join("")
    .slice(0, 2);

  return (
    <div
      className={`${className} flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#075e59]/10 bg-[#075e59]/10 text-xs font-bold text-[#075e59]`}
    >
      {imageUrl && !failed ? (
        <img
          src={imageUrl}
          alt={
            student.full_name ||
            "Student profile"
          }
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{initials || "ST"}</span>
      )}
    </div>
  );
}

export default function Students({ initialData }) {
  const {
    students,
    departments,
    years,
    pagination,

    search,
    departmentId,
    year,
    semester,

    loading,
    error,

    handleSearch,
    handleDepartmentChange,
    handleYearChange,
    handleSemesterChange,
    handlePageChange,

    clearFilters,
    refresh,
  } = useStudents(initialData);

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [updateMessage, setUpdateMessage] = useState("");

  const [academicStudents, setAcademicStudents] = useState([]);
  const [academicLoading, setAcademicLoading] = useState(true);
  const [academicError, setAcademicError] = useState("");

  const [expandedId, setExpandedId] = useState(null);

  const loadAcademicStudents = useCallback(async () => {
    setAcademicLoading(true);
    setAcademicError("");

    try {
      const records = await getAcademicStudents();
      setAcademicStudents(records);
    } catch (err) {
      setAcademicError(err.message);
    } finally {
      setAcademicLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAcademicStudents();
  }, [loadAcademicStudents]);

  const refreshAll = async () => {
    await Promise.all([
      refresh(),
      loadAcademicStudents(),
    ]);
  };

  const handleStudentUpdated = async () => {
    setSelectedStudent(null);
    setUpdateMessage("Student updated successfully.");

    await refreshAll();

    setTimeout(() => {
      setUpdateMessage("");
    }, 3000);
  };

  const academicByStudentId = new Map(
    academicStudents.map((item) => [
      Number(item.student_id),
      item,
    ])
  );

  const findAcademic = (student) => ({
    ...(academicByStudentId.get(Number(student.id)) || {}),
    ...student,
    ...(student.academic || {}),
  });

  const handleEditStudent = (student) => {
    const academic = findAcademic(student);

    setSelectedStudent({
      ...student,

      program_name: academic.program_name,
      session_name: academic.session_name,
      regulation_code: academic.regulation_code,
      semester_name: academic.semester_name,
      section_name: academic.section_name,
      enrollment_status: academic.enrollment_status,

      program_id: academic.program_id,
      academic_session_id: academic.academic_session_id,
      regulation_id: academic.regulation_id,
      section_id: academic.section_id,
      semester_id: academic.semester_id,

      academic: {
        ...academic,
      },
    });
  };

  const enrolledCount = academicStudents.filter(
    (item) => item.enrollment_status === "ENROLLED"
  ).length;

  const semesterOptions = [
    { id: 1, name: "Semester 1", year: 1 },
    { id: 2, name: "Semester 2", year: 1 },
    { id: 3, name: "Semester 3", year: 2 },
    { id: 4, name: "Semester 4", year: 2 },
    { id: 5, name: "Semester 5", year: 3 },
    { id: 6, name: "Semester 6", year: 3 },
  ];

  const availableSemesters = semesterOptions.filter(
    (item) =>
      !year || item.year === Number(year)
  );

  return (
    <div className="space-y-5 pb-12">
      {/* HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#075e59] sm:text-3xl">
            Students
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage student profiles and academic enrollment.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={refreshAll}
            disabled={loading || academicLoading}
            className="inline-flex items-center gap-2 rounded-xl border border-[#075e59]/20 bg-white px-4 py-2.5 text-sm font-bold text-[#075e59] disabled:opacity-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <Link
            href="/add-students"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#075e59] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#054a46]"
          >
            <Plus size={17} />
            Add Student
          </Link>
        </div>
      </div>

      {/* MESSAGES */}

      {updateMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          {updateMessage}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {academicError && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertCircle size={18} className="shrink-0" />
          <span>
            Academic details could not be loaded:{" "}
            {academicError}
          </span>
        </div>
      )}

      {/* SUMMARY */}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-[#075e59]/10">
          <div className="flex items-center gap-2 text-[#075e59]">
            <Users size={18} />
            <span className="text-xs font-semibold">
              Total Students
            </span>
          </div>

          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {pagination.totalRecords}
          </p>
        </div>

        <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-[#075e59]/10">
          <div className="flex items-center gap-2 text-[#075e59]">
            <GraduationCap size={18} />
            <span className="text-xs font-semibold">
              Enrolled
            </span>
          </div>

          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {academicLoading ? "..." : enrolledCount}
          </p>
        </div>

        <div className="col-span-2 rounded-xl bg-white p-4 shadow-sm ring-1 ring-[#075e59]/10 sm:col-span-1">
          <div className="flex items-center gap-2 text-[#075e59]">
            <BookOpen size={18} />
            <span className="text-xs font-semibold">
              Academic Records
            </span>
          </div>

          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {academicLoading
              ? "..."
              : academicStudents.length}
          </p>
        </div>
      </div>

      {/* FILTERS */}
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#075e59]/10">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_44px]">

          {/* SEARCH */}
          <div className="relative md:col-span-2 xl:col-span-1">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) =>
                handleSearch(e.target.value)
              }
              placeholder="Search name, roll number, phone..."
              className="h-11 w-full rounded-xl border border-[#075e59]/20 bg-[#f5f1e7]/50 pl-10 pr-4 text-sm outline-none focus:border-[#075e59]"
            />
          </div>

          {/* DEPARTMENT */}
          <select
            value={departmentId}
            onChange={(e) =>
              handleDepartmentChange(e.target.value)
            }
            className="h-11 w-full rounded-xl border border-[#075e59]/20 bg-[#f5f1e7]/50 px-3 text-sm outline-none focus:border-[#075e59]"
          >
            <option value="">All Departments</option>

            {departments.map((department) => (
              <option
                key={department.id}
                value={department.id}
              >
                {department.name}
              </option>
            ))}
          </select>

          {/* YEAR */}
          <select
            value={year}
            onChange={(e) =>
              handleYearChange(e.target.value)
            }
            className="h-11 w-full rounded-xl border border-[#075e59]/20 bg-[#f5f1e7]/50 px-3 text-sm outline-none focus:border-[#075e59]"
          >
            <option value="">All Years</option>

            {years.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.name}
              </option>
            ))}
          </select>

          {/* SEMESTER */}
          <select
            value={semester}
            onChange={(e) =>
              handleSemesterChange(e.target.value)
            }
            className="h-11 w-full rounded-xl border border-[#075e59]/20 bg-[#f5f1e7]/50 px-3 text-sm outline-none focus:border-[#075e59]"
          >
            <option value="">All Semesters</option>

            {availableSemesters.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.name}
              </option>
            ))}
          </select>

          {/* CLEAR FILTERS */}
          <button
            type="button"
            onClick={clearFilters}
            title="Clear filters"
            aria-label="Clear filters"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#075e59]/20 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600"
          >
            <RotateCcw size={18} />
          </button>
        </div>
      </div>

      {/* STUDENTS TABLE */}

      <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#075e59]/10">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-extrabold text-[#075e59]">
              Student List
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {pagination.totalRecords} students found
            </p>
          </div>

          <span className="rounded-lg bg-[#075e59]/10 px-3 py-1 text-xs font-bold text-[#075e59]">
            Page {pagination.currentPage} of{" "}
            {pagination.totalPages || 1}
          </span>
        </div>

        {/* DESKTOP TABLE */}

        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#f5f1e7]/60 text-xs font-extrabold uppercase text-[#075e59]">
              <tr>
                <th className="px-5 py-4">Student</th>
                <th className="px-5 py-4">Roll Number</th>
                <th className="px-5 py-4">Program</th>
                <th className="px-5 py-4">Semester</th>
                <th className="px-5 py-4">Enrollment</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-14 text-center text-sm text-[#075e59]"
                  >
                    Loading students...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-14 text-center text-sm text-slate-500"
                  >
                    No students found.
                  </td>
                </tr>
              ) : (
                students.map((student) => {
                  const academic = findAcademic(student);

                  const expanded =
                    expandedId === student.id;

                  return (
                    <tr key={student.id}>
                      <td colSpan={6} className="p-0">
                        <div className="grid grid-cols-[1.3fr_1fr_1.4fr_1.5fr_1fr_1fr] items-center gap-3 px-5 py-4">
                          <div className="flex min-w-0 items-center gap-3">
                            
                            <StudentAvatar
                              student={student}
                              className="h-10 w-10"
                            />

                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-slate-800">
                                {student.full_name ||
                                  "Name not available"}
                              </p>

                              <p className="text-xs text-slate-500">
                                ID: {student.id}
                              </p>
                            </div>
                          </div>

                          <p className="text-xs font-bold text-slate-700">
                            {student.roll_number || "—"}
                          </p>

                          <p className="text-xs font-semibold text-slate-700">
                            {academic?.program_name || "—"}
                          </p>

                          <p className="text-xs font-medium text-slate-700">
                            {academic?.semester_name ||
                              (student.current_year
                                ? `Year ${student.current_year}`
                                : "—")}
                          </p>

                          <div>
                            <EnrollmentBadge
                              status={
                                academic?.enrollment_status
                              }
                            />
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedId(
                                  expanded ? null : student.id
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700"
                            >
                              {expanded ? (
                                <ChevronUp size={14} />
                              ) : (
                                <ChevronDown size={14} />
                              )}
                              Details
                            </button>

                            <button
                              type="button"
                              onClick={() => handleEditStudent(student)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#f5f1e7] px-3 py-2 text-xs font-bold text-[#075e59]"
                            >
                              <Pencil size={14} />
                              Edit
                            </button>
                          </div>
                        </div>

                        {expanded && (
                          <div className="grid gap-4 border-t border-slate-100 bg-[#f7f9f7] px-6 py-5 sm:grid-cols-2 xl:grid-cols-4">
                            <Detail
                              icon={GraduationCap}
                              label="Program"
                              value={academic?.program_name}
                            />

                            <Detail
                              icon={BookOpen}
                              label="Regulation"
                              value={academic?.regulation_code}
                            />

                            <Detail
                              icon={CalendarDays}
                              label="Academic Session"
                              value={academic?.session_name}
                            />

                            <Detail
                              icon={BookOpen}
                              label="Semester"
                              value={academic?.semester_name}
                            />

                            <Detail
                              icon={Users}
                              label="Section"
                              value={academic?.section_name}
                            />

                            <Detail
                              icon={Users}
                              label="Registration Number"
                              value={
                                academic?.registration_number ||
                                student.registration_number
                              }
                            />

                            <Detail
                              icon={Users}
                              label="Department"
                              value={student.department}
                            />

                            <Detail
                              icon={Users}
                              label="Phone"
                              value={student.phone}
                            />
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* MOBILE / TABLET CARDS */}

        <div className="divide-y divide-slate-100 lg:hidden">
          {loading ? (
            <p className="p-10 text-center text-sm text-slate-500">
              Loading students...
            </p>
          ) : students.length === 0 ? (
            <p className="p-10 text-center text-sm text-slate-500">
              No students found.
            </p>
          ) : (
            students.map((student) => {
              const academic = findAcademic(student);
              const expanded = expandedId === student.id;

              return (
                <div
                  key={student.id}
                  className="space-y-3 p-4"
                >
                  <div className="flex items-center gap-3">
                    
                    <StudentAvatar
                      student={student}
                      className="h-12 w-12"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-800">
                        {student.full_name}
                      </p>

                      <p className="text-xs text-slate-500">
                        {student.roll_number}
                      </p>
                    </div>

                    <EnrollmentBadge
                      status={academic?.enrollment_status}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Detail
                      icon={GraduationCap}
                      label="Program"
                      value={academic?.program_name}
                    />

                    <Detail
                      icon={BookOpen}
                      label="Semester"
                      value={academic?.semester_name}
                    />
                  </div>

                  {expanded && (
                    <div className="grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-3">
                      <Detail
                        icon={BookOpen}
                        label="Regulation"
                        value={academic?.regulation_code}
                      />

                      <Detail
                        icon={CalendarDays}
                        label="Session"
                        value={academic?.session_name}
                      />

                      <Detail
                        icon={Users}
                        label="Section"
                        value={academic?.section_name}
                      />

                      <Detail
                        icon={Users}
                        label="Phone"
                        value={student.phone}
                      />

                      <Detail
                        icon={Users}
                        label="Department"
                        value={student.department}
                      />

                      <Detail
                        icon={Users}
                        label="Registration"
                        value={
                          academic?.registration_number ||
                          student.registration_number
                        }
                      />
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        setExpandedId(
                          expanded ? null : student.id
                        )
                      }
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700"
                    >
                      {expanded ? (
                        <ChevronUp size={14} />
                      ) : (
                        <ChevronDown size={14} />
                      )}
                      Details
                    </button>

                    <button
                      onClick={() => handleEditStudent(student)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#075e59] px-3 py-2 text-xs font-bold text-white"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* PAGINATION */}

        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-slate-500">
            Showing{" "}
            <strong>{students.length}</strong> of{" "}
            <strong>{pagination.totalRecords}</strong>{" "}
            students
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled={
                !pagination.hasPreviousPage || loading
              }
              onClick={() =>
                handlePageChange(
                  pagination.currentPage - 1
                )
              }
              className="rounded-lg border border-[#075e59]/20 px-4 py-2 text-xs font-bold text-[#075e59] disabled:opacity-40"
            >
              Previous
            </button>

            <span className="px-2 text-sm font-bold text-[#075e59]">
              {pagination.currentPage}
            </span>

            <button
              disabled={!pagination.hasNextPage || loading}
              onClick={() =>
                handlePageChange(
                  pagination.currentPage + 1
                )
              }
              className="rounded-lg border border-[#075e59]/20 px-4 py-2 text-xs font-bold text-[#075e59] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* EDIT STUDENT MODAL */}

      <EditStudentModal
        student={selectedStudent}
        isOpen={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        onUpdated={handleStudentUpdated}
      />
    </div>
  );
}