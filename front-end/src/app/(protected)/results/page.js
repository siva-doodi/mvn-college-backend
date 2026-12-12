"use client";

import { useMemo, useState } from "react";
import { 
  Upload, 
  Search, 
  Save, 
  FileSpreadsheet, 
  Award, 
  BookOpen, 
  AlertTriangle,
  CheckCircle2
} from "lucide-react";

const academicSessions = [
  { id: 1, name: "2026-2027" },
  { id: 2, name: "2025-2026" },
];

const programs = [
  { id: 1, name: "B.Sc Computer Science", code: "BSC-CS" },
  { id: 2, name: "B.Com", code: "BCOM" },
];

const semesters = [
  { id: 1, program_id: 1, year_number: 1, semester_number: 1, semester_name: "Semester 1" },
  { id: 2, program_id: 1, year_number: 1, semester_number: 2, semester_name: "Semester 2" },
  { id: 3, program_id: 1, year_number: 2, semester_number: 3, semester_name: "Semester 3" },
  { id: 4, program_id: 2, year_number: 1, semester_number: 1, semester_name: "Semester 1" },
];

const subjects = [
  { id: 1, semester_id: 1, code: "CS101", name: "Programming in C", internal_max: 25, external_max: 75 },
  { id: 2, semester_id: 1, code: "CS102", name: "Mathematics - I", internal_max: 25, external_max: 75 },
  { id: 3, semester_id: 2, code: "CS201", name: "Data Structures", internal_max: 25, external_max: 75 },
  { id: 4, semester_id: 3, code: "CS301", name: "Database Management", internal_max: 25, external_max: 75 },
  { id: 5, semester_id: 4, code: "BC101", name: "Financial Accounting", internal_max: 25, external_max: 75 },
];

const students = [
  { id: 1, roll_number: "CS2026001", name: "Rahul Kumar", internal: 20, external: 62 },
  { id: 2, roll_number: "CS2026002", name: "Priya Sharma", internal: 22, external: 68 },
  { id: 3, roll_number: "CS2026003", name: "Arjun Reddy", internal: 18, external: 55 },
  { id: 4, roll_number: "CS2026004", name: "Sneha Rao", internal: 23, external: 70 },
  { id: 5, roll_number: "CS2026005", name: "Kiran Kumar", internal: 15, external: 48 },
];

const initialMarks = students.map((student) => ({
  student_id: student.id,
  roll_number: student.roll_number,
  name: student.name,
  marks: student.internal,
}));

export default function ResultsPage() {
  const [sessionId, setSessionId] = useState("1");
  const [programId, setProgramId] = useState("1");
  const [semesterId, setSemesterId] = useState("1");
  const [subjectId, setSubjectId] = useState("1");
  const [assessment, setAssessment] = useState("internal");
  const [search, setSearch] = useState("");
  const [file, setFile] = useState(null);
  const [marks, setMarks] = useState(initialMarks);
  const [message, setMessage] = useState("");

  const selectedSemester = semesters.find(
    (item) => item.id === Number(semesterId)
  );

  const selectedSubject = subjects.find(
    (item) => item.id === Number(subjectId)
  );

  const availableSemesters = semesters.filter(
    (item) => item.program_id === Number(programId)
  );

  const availableSubjects = subjects.filter(
    (item) => item.semester_id === Number(semesterId)
  );

  const maxMarks = selectedSubject
    ? selectedSubject[`${assessment}_max`]
    : 0;

  const filteredStudents = useMemo(() => {
    return marks.filter((student) => {
      const value = search.toLowerCase();

      return (
        student.name.toLowerCase().includes(value) ||
        student.roll_number.toLowerCase().includes(value)
      );
    });
  }, [marks, search]);

  const updateMark = (studentId, value) => {
    setMarks((previous) =>
      previous.map((student) =>
        student.student_id === studentId
          ? { ...student, marks: value }
          : student
      )
    );
  };

  const changeProgram = (value) => {
    setProgramId(value);

    const firstSemester = semesters.find(
      (item) => item.program_id === Number(value)
    );

    setSemesterId(firstSemester ? String(firstSemester.id) : "");

    const firstSubject = subjects.find(
      (item) => item.semester_id === firstSemester?.id
    );

    setSubjectId(firstSubject ? String(firstSubject.id) : "");
    setMarks(initialMarks);
    setFile(null);
    setMessage("");
  };

  const changeSemester = (value) => {
    setSemesterId(value);

    const firstSubject = subjects.find(
      (item) => item.semester_id === Number(value)
    );

    setSubjectId(firstSubject ? String(firstSubject.id) : "");
    setMarks(initialMarks);
    setFile(null);
    setMessage("");
  };

  const changeSubject = (value) => {
    setSubjectId(value);
    setMarks(initialMarks);
    setFile(null);
    setMessage("");
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    setFile(selectedFile);
    setMessage("");
  };

  const handleSave = () => {
    setMessage(
      "Demo only: marks are currently stored in frontend state. Connect the save API to persist them."
    );
  };

  const handleUpload = () => {
    if (!file) {
      setMessage("Please select an Excel or CSV file first.");
      return;
    }

    setMessage(
      `Selected ${file.name}. Actual Excel parsing and upload will be implemented when the backend API is connected.`
    );
  };

  return (
    <div className="min-h-screen bg-[#f5f1e7] p-4 md:p-8 selection:bg-[#075e59] selection:text-white pb-16">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#075e59]/10 px-3 py-1 text-xs font-bold text-[#075e59] tracking-wide uppercase">
              <BookOpen size={14} />
              Examination Management
            </div>
            <h1 className="mt-3 text-3xl font-extrabold text-[#075e59] tracking-tight">
              Student Results
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-500">
              Upload, enter and manage student internal and external marks.
            </p>
          </div>

          <div className="rounded-2xl border border-[#075e59]/10 bg-white px-5 py-3 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Current assessment</p>
            <p className="mt-0.5 text-lg font-extrabold capitalize text-[#075e59]">
              {assessment} Examination
            </p>
          </div>
        </div>

        {/* Selection */}
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#075e59]/10">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-[#075e59]">
              1. Select Academic Details
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-500">
              Select the academic session, program, semester and subject.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">Academic Session</label>
              <select
                value={sessionId}
                onChange={(e) => setSessionId(e.target.value)}
                className="w-full rounded-xl border border-[#075e59]/20 bg-[#f5f1e7]/50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#075e59] focus:bg-white focus:ring-4 focus:ring-[#075e59]/10"
              >
                {academicSessions.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">Degree Program</label>
              <select
                value={programId}
                onChange={(e) => changeProgram(e.target.value)}
                className="w-full rounded-xl border border-[#075e59]/20 bg-[#f5f1e7]/50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#075e59] focus:bg-white focus:ring-4 focus:ring-[#075e59]/10"
              >
                {programs.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">Semester</label>
              <select
                value={semesterId}
                onChange={(e) => changeSemester(e.target.value)}
                className="w-full rounded-xl border border-[#075e59]/20 bg-[#f5f1e7]/50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#075e59] focus:bg-white focus:ring-4 focus:ring-[#075e59]/10"
              >
                {availableSemesters.map((item) => (
                  <option key={item.id} value={item.id}>
                    Year {item.year_number} - {item.semester_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => changeSubject(e.target.value)}
                className="w-full rounded-xl border border-[#075e59]/20 bg-[#f5f1e7]/50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#075e59] focus:bg-white focus:ring-4 focus:ring-[#075e59]/10"
              >
                {availableSubjects.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.code} - {item.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedSemester && selectedSubject && (
            <div className="mt-6 flex flex-wrap gap-3 text-xs">
              <span className="rounded-lg bg-[#f5f1e7] px-3 py-2 font-semibold text-[#075e59] border border-[#075e59]/10">
                Semester ID: {selectedSemester.id}
              </span>
              <span className="rounded-lg bg-[#f5f1e7] px-3 py-2 font-semibold text-[#075e59] border border-[#075e59]/10">
                Year: {selectedSemester.year_number}
              </span>
              <span className="rounded-lg bg-[#f5f1e7] px-3 py-2 font-semibold text-[#075e59] border border-[#075e59]/10">
                Subject ID: {selectedSubject.id}
              </span>
              <span className="rounded-lg bg-[#075e59]/10 px-3 py-2 font-bold text-[#075e59] border border-[#075e59]/20">
                Maximum marks: {maxMarks}
              </span>
            </div>
          )}
        </section>

        {/* Assessment type */}
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#075e59]/10">
          <h2 className="text-lg font-bold text-[#075e59]">
            2. Select Assessment Type
          </h2>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Internal and External marks are uploaded separately.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => { setAssessment("internal"); setMessage(""); }}
              className={`group relative overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 ${
                assessment === "internal"
                  ? "border-[#075e59] bg-[#075e59]/5 ring-2 ring-[#075e59]/20 shadow-md shadow-[#075e59]/10"
                  : "border-slate-200 bg-white hover:border-[#075e59]/40 hover:bg-[#f5f1e7]/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-extrabold text-[#075e59] text-lg">Internal Assessment</p>
                  <p className="mt-1 text-sm font-medium text-slate-600">
                    Maximum marks: <span className="font-bold text-[#075e59]">{selectedSubject?.internal_max ?? 0}</span>
                  </p>
                </div>
                <div className={`rounded-full p-3 ${assessment === "internal" ? "bg-[#075e59] text-white" : "bg-[#f5f1e7] text-slate-400 group-hover:text-[#075e59]"}`}>
                  <Award size={24} />
                </div>
              </div>
              <p className={`mt-4 inline-flex items-center gap-1.5 text-xs font-bold ${assessment === "internal" ? "text-[#075e59]" : "text-slate-500"}`}>
                {assessment === "internal" ? <><CheckCircle2 size={14}/> Selected</> : "Select Internal"}
              </p>
            </button>

            <button
              type="button"
              onClick={() => { setAssessment("external"); setMessage(""); }}
              className={`group relative overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 ${
                assessment === "external"
                  ? "border-[#075e59] bg-[#075e59]/5 ring-2 ring-[#075e59]/20 shadow-md shadow-[#075e59]/10"
                  : "border-slate-200 bg-white hover:border-[#075e59]/40 hover:bg-[#f5f1e7]/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-extrabold text-[#075e59] text-lg">External Assessment</p>
                  <p className="mt-1 text-sm font-medium text-slate-600">
                    Maximum marks: <span className="font-bold text-[#075e59]">{selectedSubject?.external_max ?? 0}</span>
                  </p>
                </div>
                <div className={`rounded-full p-3 ${assessment === "external" ? "bg-[#075e59] text-white" : "bg-[#f5f1e7] text-slate-400 group-hover:text-[#075e59]"}`}>
                  <Award size={24} />
                </div>
              </div>
              <p className={`mt-4 inline-flex items-center gap-1.5 text-xs font-bold ${assessment === "external" ? "text-[#075e59]" : "text-slate-500"}`}>
                {assessment === "external" ? <><CheckCircle2 size={14}/> Selected</> : "Select External"}
              </p>
            </button>
          </div>
        </section>

        {/* Upload */}
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#075e59]/10">
          <div>
            <h2 className="text-lg font-bold text-[#075e59]">
              3. Upload Marks File
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-500">
              Upload the marks file for the selected subject and assessment.
            </p>
          </div>

          <div className="mt-5 rounded-2xl border-2 border-dashed border-[#075e59]/30 bg-[#f5f1e7]/40 p-8 text-center transition-colors hover:bg-[#f5f1e7]/70">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#075e59]/10 text-[#075e59]">
              <Upload size={26} />
            </div>

            <p className="mt-4 text-lg font-bold text-[#075e59]">
              Choose your Excel or CSV file
            </p>
            <p className="mt-1 text-sm font-medium text-slate-500">
              Supported formats: .xlsx, .xls, .csv
            </p>

            <input
              id="marks-file"
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />

            <label
              htmlFor="marks-file"
              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#075e59] px-6 py-3 text-sm font-bold text-[#f5f1e7] shadow-md shadow-[#075e59]/20 transition-all hover:bg-[#054a46] hover:-translate-y-0.5"
            >
              <FileSpreadsheet size={18} />
              Browse File
            </label>

            {file && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200">
                <CheckCircle2 size={16} />
                Selected: {file.name}
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold text-slate-500">
              Required columns: <code className="bg-slate-100 px-1.5 py-0.5 rounded">roll_number</code>, <code className="bg-slate-100 px-1.5 py-0.5 rounded">marks_obtained</code>
            </p>

            <button
              type="button"
              onClick={handleUpload}
              className="rounded-xl border-2 border-[#075e59] px-5 py-2.5 text-sm font-bold text-[#075e59] transition-colors hover:bg-[#075e59] hover:text-[#f5f1e7]"
            >
              Preview Upload
            </button>
          </div>
        </section>

        {/* Marks entry */}
        <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-[#075e59]/10">
          <div className="flex flex-col gap-4 border-b border-[#075e59]/10 p-6 sm:flex-row sm:items-center sm:justify-between bg-[#f5f1e7]/30">
            <div>
              <h2 className="text-lg font-bold text-[#075e59]">
                4. Student Marks Entry
              </h2>
              <p className="mt-1 text-sm font-medium text-slate-500">
                Review or manually enter marks for each student.
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="search"
                placeholder="Search roll number or name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-[#075e59]/20 bg-white pl-10 pr-4 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-[#075e59] focus:ring-4 focus:ring-[#075e59]/10"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-[#f5f1e7]/60 text-[#075e59] text-xs uppercase tracking-wider font-extrabold border-b border-[#075e59]/10">
                <tr>
                  <th className="px-6 py-5">S.No</th>
                  <th className="px-6 py-5">Roll Number</th>
                  <th className="px-6 py-5">Student Name</th>
                  <th className="px-6 py-5">Assessment</th>
                  <th className="px-6 py-5">Max Marks</th>
                  <th className="px-6 py-5">Marks Obtained</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#075e59]/5">
                {filteredStudents.map((student, index) => (
                  <tr key={student.student_id} className="transition-colors hover:bg-[#f5f1e7]/40">
                    <td className="px-6 py-4 font-semibold text-slate-400">
                      {index + 1}
                    </td>
                    <td className="px-6 py-4 font-bold text-[#075e59]">
                      {student.roll_number}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-800">
                      {student.name}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold capitalize text-slate-600">
                        {assessment}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-600">
                      {maxMarks}
                    </td>
                    <td className="px-6 py-4">
                      <input
                        type="number"
                        min="0"
                        max={maxMarks}
                        value={student.marks}
                        onChange={(e) => updateMark(student.student_id, e.target.value)}
                        className="w-24 rounded-xl border border-[#075e59]/20 bg-[#f5f1e7]/50 px-4 py-2 text-sm font-bold text-[#075e59] outline-none transition focus:border-[#075e59] focus:bg-white focus:ring-4 focus:ring-[#075e59]/10"
                      />
                    </td>
                  </tr>
                ))}

                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-6 py-16 text-center text-slate-500">
                      <p className="text-lg font-bold text-slate-700">No students found</p>
                      <p className="mt-1 text-sm">Try adjusting your search criteria.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-4 border-t border-[#075e59]/10 p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-bold text-slate-500">
              Showing <span className="text-[#075e59]">{filteredStudents.length}</span> students
            </p>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#075e59] px-6 py-3 text-sm font-bold text-[#f5f1e7] shadow-md shadow-[#075e59]/20 transition-all hover:bg-[#054a46] hover:-translate-y-0.5"
            >
              <Save size={18} />
              Save {assessment === "internal" ? "Internal" : "External"} Marks
            </button>
          </div>
        </section>

        {/* Information */}
        {message && (
          <div className="rounded-2xl border border-[#075e59]/20 bg-[#075e59]/5 p-5 text-sm font-medium text-[#075e59] flex items-start gap-3 shadow-sm">
            <div className="mt-0.5 shrink-0"><BookOpen size={18} /></div>
            <p>{message}</p>
          </div>
        )}

        {/* Demo Alert */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm flex items-start gap-3">
          <div className="mt-0.5 shrink-0 text-amber-600"><AlertTriangle size={20} /></div>
          <div>
            <p className="text-sm font-bold text-amber-900">
              Important: Demo page
            </p>
            <p className="mt-1 text-sm font-medium text-amber-800 leading-relaxed">
              This page uses sample data. File parsing, database saving,
              duplicate validation and result publishing will be connected
              through backend APIs later.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}