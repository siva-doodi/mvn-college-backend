
"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  Upload,
  FileSpreadsheet,
  Download,
  X,
  CheckCircle2,
  AlertCircle,
  Users,
  ArrowLeft,
  Loader2,
  CloudUpload,
  FileCheck,
  RefreshCw,
  GraduationCap,
  ChevronRight,
} from "lucide-react";

// ============================================
// API CONFIGURATION
// ============================================

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const TEMPLATE_URL =
  `${API_BASE}/api/students/download-template`;

const UPLOAD_URL =
  `${API_BASE}/api/students/bulk-upload`;

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const card =
  "rounded-2xl bg-white shadow-sm ring-1 ring-[#075e59]/10";

const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#075e59] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#054a46] disabled:cursor-not-allowed disabled:opacity-50";

const ghostBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#075e59]/20 bg-white px-4 py-2.5 text-sm font-bold text-[#075e59] transition hover:bg-[#f5f1e7]";

// ============================================
// HELPERS
// ============================================

function getAdminToken() {
  if (typeof window === "undefined") {
    return "";
  }

  return localStorage.getItem("admin_token") || "";
}

async function getErrorMessage(response) {
  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    return (
      data.message ||
      "Your login session has expired. Please log in as administrator."
    );
  }

  if (response.status === 403) {
    return (
      data.message ||
      "Administrator access required. Please log in using the admin account."
    );
  }

  if (response.status === 404) {
    return "API endpoint not found. Check backend routes and restart the backend server.";
  }

  return (
    data.message ||
    `Request failed with status ${response.status}`
  );
}

function formatFileSize(bytes) {
  if (!bytes) return "0 B";

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFilename(response) {
  const disposition =
    response.headers.get("content-disposition") || "";

  const match = disposition.match(
    /filename="?([^";]+)"?/i
  );

  return match?.[1] ||
    "student_bulk_upload_template.xlsx";
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function AddStudentPage() {
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  // ==========================================
  // SELECT FILE
  // ==========================================

  const selectFile = (selectedFile) => {
    setError("");
    setResult(null);

    if (!selectedFile) return;

    const extension =
      selectedFile.name.split(".").pop()?.toLowerCase();

    if (
      !["xlsx", "xls", "csv"].includes(extension)
    ) {
      setFile(null);
      setError(
        "Invalid file format. Upload an Excel (.xlsx, .xls) or CSV file."
      );
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setFile(null);
      setError(
        "File is too large. Maximum allowed size is 5 MB."
      );
      return;
    }

    if (selectedFile.size === 0) {
      setFile(null);
      setError("The selected file is empty.");
      return;
    }

    setFile(selectedFile);
  };

  const handleFileChange = (event) => {
    selectFile(event.target.files?.[0]);

    event.target.value = "";
  };

  const handleDrop = (event) => {
    event.preventDefault();

    setIsDragging(false);

    if (uploading || downloading) return;

    selectFile(event.dataTransfer.files?.[0]);
  };

  const removeFile = () => {
    if (uploading) return;

    setFile(null);
    setError("");
    setResult(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const resetUpload = () => {
    setFile(null);
    setResult(null);
    setError("");
    setIsDragging(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // ==========================================
  // DOWNLOAD TEMPLATE
  // ==========================================

  const downloadTemplate = async () => {
    if (downloading || uploading) return;

    setDownloading(true);
    setError("");

    try {
      const token = getAdminToken();

      if (!token) {
        throw new Error(
          "Admin login token not found. Please log in as administrator."
        );
      }

      const response = await fetch(TEMPLATE_URL, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(
          await getErrorMessage(response)
        );
      }

      const blob = await response.blob();

      if (!blob.size) {
        throw new Error(
          "Downloaded template is empty."
        );
      }

      const objectUrl = URL.createObjectURL(blob);

      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = getFilename(response);

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
      }, 1000);
    } catch (err) {
      setError(
        err.message ||
        "Unable to download Excel template."
      );
    } finally {
      setDownloading(false);
    }
  };

  // ==========================================
  // UPLOAD STUDENTS
  // ==========================================

  const uploadFile = async () => {
    if (!file || uploading || downloading) return;

    setUploading(true);
    setError("");
    setResult(null);

    try {
      const token = getAdminToken();

      if (!token) {
        throw new Error(
          "Admin login token not found. Please log in as administrator."
        );
      }

      const formData = new FormData();

      // Must match upload.single("file") in backend.
      formData.append("file", file);

      const response = await fetch(UPLOAD_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      // Do not manually set Content-Type.
      // Browser automatically adds multipart boundary.

      if (!response.ok) {
        throw new Error(
          await getErrorMessage(response)
        );
      }

      const data = await response.json();

      if (!data.data) {
        throw new Error(
          data.message ||
          "Invalid upload response from server."
        );
      }

      // A batch can contain successful and failed rows.
      // Show the complete result rather than hiding
      // failed records.
      setResult(data);
      setFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      setError(
        err.message ||
        "Student bulk upload failed."
      );
    } finally {
      setUploading(false);
    }
  };

  // ==========================================
  // RESULT DATA
  // ==========================================

  const uploadData = result?.data || {};

  const summary = {
    total_records:
      Number(uploadData.total_records) || 0,

    successful_records:
      Number(uploadData.successful_records) || 0,

    failed_records:
      Number(uploadData.failed_records) || 0,
  };

  const successfulStudents =
    Array.isArray(uploadData.successful)
      ? uploadData.successful
      : [];

  const failedStudents =
    Array.isArray(uploadData.failed)
      ? uploadData.failed
      : [];

  const allSuccessful =
    summary.total_records > 0 &&
    summary.failed_records === 0;

  const partialSuccess =
    summary.successful_records > 0 &&
    summary.failed_records > 0;

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="space-y-6 pb-12">

      {/* PAGE HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-500">
            <Link
              href="/students"
              className="hover:text-[#075e59]"
            >
              Students
            </Link>

            <ChevronRight size={15} />

            <span className="font-bold text-[#075e59]">
              Add Students
            </span>
          </div>

          <h1 className="text-2xl font-extrabold text-[#075e59] sm:text-3xl">
            Add Students
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Register multiple students using Excel or CSV.
          </p>
        </div>

        <Link href="/students" className={ghostBtn}>
          <ArrowLeft size={16} />
          Back to Students
        </Link>
      </div>

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700"
        >
          <AlertCircle
            size={20}
            className="mt-0.5 shrink-0"
          />

          <div className="min-w-0 flex-1">
            {error}
          </div>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* ======================================
          RESULT SCREEN
      ====================================== */}

      {result ? (
        <div className="space-y-6">

          {/* SUMMARY */}

          <div className={`${card} p-5 sm:p-7`}>
            <div className="flex items-start gap-4">
              <div
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${
                  allSuccessful
                    ? "bg-emerald-50 text-emerald-600"
                    : partialSuccess
                    ? "bg-amber-50 text-amber-600"
                    : "bg-rose-50 text-rose-600"
                }`}
              >
                {allSuccessful ? (
                  <CheckCircle2 size={25} />
                ) : (
                  <AlertCircle size={25} />
                )}
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-[#075e59]">
                  {allSuccessful
                    ? "All students registered successfully"
                    : partialSuccess
                    ? "Upload completed with some errors"
                    : "No students were registered"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {allSuccessful
                    ? "All uploaded students were saved successfully."
                    : "Review the failed rows below and correct your Excel file."}
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <StatCard
                title="Total Records"
                value={summary.total_records}
                icon={Users}
                color="teal"
              />

              <StatCard
                title="Successful"
                value={summary.successful_records}
                icon={CheckCircle2}
                color="green"
              />

              <StatCard
                title="Failed"
                value={summary.failed_records}
                icon={AlertCircle}
                color="red"
              />
            </div>
          </div>

          {/* SUCCESSFUL STUDENTS */}

          {successfulStudents.length > 0 && (
            <div className={`${card} overflow-hidden`}>
              <div className="border-b border-[#075e59]/10 bg-[#f5f1e7]/40 px-5 py-4">
                <h3 className="text-lg font-extrabold text-[#075e59]">
                  Successfully Registered Students
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Students registered in the database.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-[#f5f1e7]/60 text-xs font-bold uppercase text-[#075e59]">
                    <tr>
                      <th className="px-5 py-4">
                        Excel Row
                      </th>
                      <th className="px-5 py-4">
                        Student
                      </th>
                      <th className="px-5 py-4">
                        Roll Number
                      </th>
                      <th className="px-5 py-4">
                        Registration
                      </th>
                      <th className="px-5 py-4">
                        Semester
                      </th>
                      <th className="px-5 py-4">
                        Status
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {successfulStudents.map(
                      (student, index) => (
                        <tr
                          key={
                            student.student_id ||
                            index
                          }
                          className="hover:bg-[#f5f1e7]/30"
                        >
                          <td className="px-5 py-4 text-slate-500">
                            {student.row}
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#075e59]/10 font-bold text-[#075e59]">
                                {student.name?.charAt(0)?.toUpperCase() ||
                                  "S"}
                              </div>

                              <div>
                                <p className="font-bold text-slate-800">
                                  {student.name || "-"}
                                </p>

                                <p className="text-xs text-slate-500">
                                  {student.email || ""}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4 font-semibold text-slate-700">
                            {student.roll_number || "-"}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {student.registration_number || "-"}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {student.semester_id
                              ? `Semester ${student.semester_id}`
                              : "-"}
                          </td>

                          <td className="px-5 py-4">
                            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                              Registered
                            </span>
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* FAILED STUDENTS */}

          {failedStudents.length > 0 && (
            <div className={`${card} overflow-hidden`}>
              <div className="border-b border-rose-100 bg-rose-50/50 px-5 py-4">
                <h3 className="text-lg font-extrabold text-rose-700">
                  Failed Student Records
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Correct these rows and upload again.
                  Already registered students should not
                  be uploaded again.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left text-sm">
                  <thead className="bg-[#f5f1e7]/60 text-xs font-bold uppercase text-[#075e59]">
                    <tr>
                      <th className="px-5 py-4">
                        Row
                      </th>
                      <th className="px-5 py-4">
                        Email
                      </th>
                      <th className="px-5 py-4">
                        Roll Number
                      </th>
                      <th className="px-5 py-4">
                        Registration
                      </th>
                      <th className="px-5 py-4">
                        Error
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {failedStudents.map(
                      (student, index) => (
                        <tr
                          key={`${student.row}-${index}`}
                          className="align-top"
                        >
                          <td className="px-5 py-4 font-bold text-slate-600">
                            {student.row}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {student.email || "-"}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {student.roll_number || "-"}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {student.registration_number || "-"}
                          </td>

                          <td className="px-5 py-4">
                            <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                              {student.reason ||
                                "Unknown error"}
                            </div>
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* RESULT ACTIONS */}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={resetUpload}
              className={primaryBtn}
            >
              <RefreshCw size={17} />
              Upload Another File
            </button>

            <Link
              href="/students"
              className={ghostBtn}
            >
              <Users size={17} />
              View Students
            </Link>

            <Link
              href="/examinations/marks"
              className={ghostBtn}
            >
              <FileCheck size={17} />
              Student Marks Entry
            </Link>
          </div>
        </div>
      ) : (
        <>

          {/* ======================================
              INSTRUCTIONS + TEMPLATE
          ====================================== */}

          <div className="grid gap-5 lg:grid-cols-3">

            <div className={`${card} p-5 sm:p-7 lg:col-span-2`}>
              <div className="flex items-start gap-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#075e59] text-white">
                  <GraduationCap size={25} />
                </div>

                <div>
                  <h2 className="text-lg font-extrabold text-[#075e59]">
                    Bulk Student Registration
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-slate-500">
                    Upload multiple students using Excel
                    or CSV. The backend matches each
                    student's department, program,
                    academic session and semester.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <InfoItem
                  number="1"
                  title="Download Template"
                />

                <InfoItem
                  number="2"
                  title="Fill Student Details"
                />

                <InfoItem
                  number="3"
                  title="Upload File"
                />
              </div>
            </div>

            {/* DOWNLOAD TEMPLATE */}

            <div className="flex flex-col justify-between rounded-2xl bg-[#075e59] p-6 text-white">
              <div>
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/10">
                  <FileSpreadsheet size={23} />
                </div>

                <h3 className="mt-4 text-lg font-extrabold">
                  Excel Template
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-white/75">
                  Download the correct Excel format
                  before adding student details.
                </p>
              </div>

              <button
                type="button"
                onClick={downloadTemplate}
                disabled={downloading || uploading}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#f5f1e7] px-4 py-3 text-sm font-bold text-[#075e59] transition hover:bg-white disabled:opacity-50"
              >
                {downloading ? (
                  <>
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                    Downloading...
                  </>
                ) : (
                  <>
                    <Download size={17} />
                    Download Template
                  </>
                )}
              </button>
            </div>
          </div>

          {/* ======================================
              UPLOAD SECTION
          ====================================== */}

          <div className={`${card} p-5 sm:p-7`}>
            <div className="mb-5">
              <h2 className="text-lg font-extrabold text-[#075e59]">
                Upload Student Excel
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Choose your completed Excel or CSV file.
              </p>
            </div>

            {!file ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() =>
                  fileInputRef.current?.click()
                }
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" ||
                    event.key === " "
                  ) {
                    event.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                }}
                onDrop={handleDrop}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-12 text-center transition ${
                  isDragging
                    ? "border-[#075e59] bg-[#075e59]/10"
                    : "border-[#075e59]/25 bg-[#f5f1e7]/40 hover:border-[#075e59]"
                }`}
              >
                <div className="grid h-16 w-16 place-items-center rounded-full bg-[#075e59]/10 text-[#075e59]">
                  <CloudUpload size={32} />
                </div>

                <h3 className="mt-4 text-base font-bold text-[#075e59]">
                  Drag and drop your file here
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  or click to browse files
                </p>

                <span className="mt-4 rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                  XLSX, XLS, CSV · Maximum 5 MB
                </span>
              </div>
            ) : (
              <div className="rounded-xl border border-[#075e59]/20 bg-[#075e59]/5 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white text-[#075e59]">
                      <FileSpreadsheet size={25} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#075e59]">
                        {file.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={removeFile}
                    disabled={uploading}
                    aria-label="Remove selected file"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-slate-500 hover:text-rose-600 disabled:opacity-50"
                  >
                    <X size={18} />
                  </button>
                </div>

                {uploading && (
                  <div className="mt-4 flex items-center gap-2 text-sm font-bold text-[#075e59]">
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                    Uploading and processing students...
                  </div>
                )}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Select student upload file"
            />

            <div className="mt-6 flex flex-col gap-4 border-t border-[#075e59]/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-slate-500">
                Verify student details before uploading.
                Existing records will not be overwritten.
              </p>

              <button
                type="button"
                onClick={uploadFile}
                disabled={
                  !file ||
                  uploading ||
                  downloading
                }
                className={`${primaryBtn} w-full sm:w-auto`}
              >
                {uploading ? (
                  <>
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                    Processing...
                  </>
                ) : (
                  <>
                    <Upload size={17} />
                    Upload Students
                  </>
                )}
              </button>
            </div>
          </div>

          {/* ======================================
              FILE REQUIREMENTS
          ====================================== */}

          <div className={`${card} p-5 sm:p-7`}>
            <h2 className="text-lg font-extrabold text-[#075e59]">
              Excel File Requirements
            </h2>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Requirement
                title="Student Details"
                description="First name, last name, email, roll number and registration number are required."
              />

              <Requirement
                title="Academic Details"
                description="Department, program, academic session, current year and semester must match database records."
              />

              <Requirement
                title="Date Format"
                description="Use YYYY-MM-DD for admission date and date of birth."
              />

              <Requirement
                title="Unique Student Records"
                description="Email, roll number and registration number must be unique."
              />
            </div>

            <div className="mt-5 rounded-xl bg-[#f5f1e7]/60 p-4 text-xs leading-relaxed text-slate-600">
              <strong className="text-[#075e59]">
                Important:
              </strong>{" "}
              Newly uploaded students will appear in
              Student Marks Entry only when the backend
              successfully creates their academic
              enrollment and their semester matches the
              selected assessment.
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ============================================
// STAT CARD
// ============================================

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}) {
  const colors = {
    teal: "bg-[#075e59]/10 text-[#075e59]",
    green: "bg-emerald-50 text-emerald-600",
    red: "bg-rose-50 text-rose-600",
  };

  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-4">
      <div
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg ${colors[color]}`}
      >
        <Icon size={21} />
      </div>

      <div>
        <p className="text-xs font-bold uppercase text-slate-500">
          {title}
        </p>

        <p className="mt-1 text-2xl font-extrabold text-[#075e59]">
          {value}
        </p>
      </div>
    </div>
  );
}

// ============================================
// INFORMATION ITEM
// ============================================

function InfoItem({ number, title }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-[#f5f1e7]/60 p-3">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#075e59] text-sm font-bold text-white">
        {number}
      </span>

      <span className="text-sm font-semibold text-[#075e59]">
        {title}
      </span>
    </div>
  );
}

// ============================================
// REQUIREMENT ITEM
// ============================================

function Requirement({
  title,
  description,
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-[#f5f1e7]/40 p-4">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white text-[#075e59]">
        <FileCheck size={19} />
      </div>

      <div>
        <h3 className="text-sm font-bold text-[#075e59]">
          {title}
        </h3>

        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}
