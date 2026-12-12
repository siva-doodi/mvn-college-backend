
"use client";

import { useMemo, useState } from "react";
import useMasterData from "@/hooks/master/useMasterData";

const TABS = [
  { key: "departments", label: "Departments" },
  { key: "programs", label: "Degree Programs" },
  { key: "sessions", label: "Academic Sessions" },
  { key: "semesters", label: "Semesters" },
  { key: "subjects", label: "Subjects" },
];

const COLUMNS = {
  departments: [
    { key: "name", label: "Department Name" },
    { key: "department_code", label: "Department Code" },
    { key: "description", label: "Description" },
  ],

  programs: [
    { key: "program_name", label: "Program Name" },
    { key: "program_code", label: "Program Code" },
    {
      key: "department",
      label: "Department",
      render: (item) =>
        item.Department?.name ||
        item.department?.name ||
        item.department_name ||
        "-",
    },
    { key: "degree_type", label: "Degree Type" },
    { key: "duration_years", label: "Duration" },
  ],

  sessions: [
    { key: "session_name", label: "Session Name" },
    { key: "start_date", label: "Start Date" },
    { key: "end_date", label: "End Date" },
    {
      key: "is_current",
      label: "Current Session",
      render: (item) => item.is_current ? "Yes" : "No",
    },
  ],

  semesters: [
    {
      key: "program",
      label: "Degree Program",
      render: (item) =>
        item.DegreeProgram?.program_name ||
        item.program?.program_name ||
        item.program_name ||
        "-",
    },
    { key: "year_number", label: "Year" },
    { key: "semester_number", label: "Semester Number" },
    { key: "semester_name", label: "Semester Name" },
  ],

  subjects: [
    { key: "subject_code", label: "Subject Code" },
    { key: "subject_name", label: "Subject Name" },
    {
      key: "semester",
      label: "Semester",
      render: (item) =>
        item.Semester?.semester_name ||
        item.semester?.semester_name ||
        item.semester_name ||
        "-",
    },
    { key: "subject_type", label: "Subject Type" },
    { key: "credits", label: "Credits" },
    { key: "max_marks", label: "Maximum Marks" },
    { key: "min_pass_marks", label: "Pass Marks" },
  ],
};

export default function MasterPage() {
  const {
    masterData,
    loading,
    error,
    refresh,
  } = useMasterData();

  const [activeTab, setActiveTab] = useState("departments");
  const [search, setSearch] = useState("");

  // Safe fallback prevents undefined property errors.
  const data = masterData || {
    departments: [],
    programs: [],
    academicSessions: [],
    semesters: [],
    subjects: [],
  };

  // Map each tab to its corresponding API data.
  const rowsByTab = {
    departments: data.departments || [],
    programs: data.programs || [],
    sessions: data.academicSessions || [],
    semesters: data.semesters || [],
    subjects: data.subjects || [],
  };

  const currentRows = rowsByTab[activeTab] || [];
  const currentColumns = COLUMNS[activeTab] || [];

  // Search current tab data.
  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return currentRows;

    return currentRows.filter((item) => {
      const values = currentColumns.map((column) => {
        if (column.render) {
          return column.render(item);
        }

        return item[column.key];
      });

      return values.some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      );
    });
  }, [currentRows, currentColumns, search]);

  const totalRecords = Object.values(rowsByTab).reduce(
    (total, rows) => total + rows.length,
    0
  );

  const activeRecords = Object.values(rowsByTab)
    .flat()
    .filter((item) => item.is_active).length;

  const inactiveRecords = totalRecords - activeRecords;

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearch("");
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-7">

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-7">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Master Data
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            Manage departments, programs, academic sessions,
            semesters and subjects.
          </p>
        </div>

        <button
          onClick={refresh}
          disabled={loading}
          className="px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-medium hover:bg-gray-100 disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button
            onClick={refresh}
            className="ml-3 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-7">

        <SummaryCard
          title="Total Records"
          value={totalRecords}
        />

        <SummaryCard
          title="Departments"
          value={data.departments.length}
        />

        <SummaryCard
          title="Active Records"
          value={activeRecords}
          color="text-green-600"
        />

        <SummaryCard
          title="Inactive Records"
          value={inactiveRecords}
          color="text-gray-500"
        />

      </div>

      {/* Tabs */}
      <div className="bg-white border border-gray-200 rounded-xl mb-5 overflow-x-auto">
        <div className="flex min-w-max">
          {TABS.map((tab) => {
            const selected = activeTab === tab.key;

            return (
              <button
                key={tab.key}
                onClick={() => handleTabChange(tab.key)}
                className={`px-5 py-4 text-sm font-medium border-b-2 transition ${
                  selected
                    ? "border-blue-600 text-blue-600 bg-blue-50/40"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                {tab.label}

                <span className="ml-2 text-xs bg-gray-100 px-2 py-1 rounded-full text-gray-600">
                  {rowsByTab[tab.key]?.length || 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">

        {/* Table Header */}
        <div className="p-5 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-semibold text-gray-900">
              {TABS.find((tab) => tab.key === activeTab)?.label}
            </h2>

            <p className="text-xs text-gray-500 mt-1">
              {filteredRows.length} records found
            </p>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search records..."
            className="w-full sm:w-72 px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">

            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-5 py-4 font-semibold">
                  #
                </th>

                {currentColumns.map((column) => (
                  <th
                    key={column.key}
                    className="px-5 py-4 font-semibold whitespace-nowrap"
                  >
                    {column.label}
                  </th>
                ))}

                <th className="px-5 py-4 font-semibold">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">

              {loading ? (
                <tr>
                  <td
                    colSpan={currentColumns.length + 2}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    Loading master data...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={currentColumns.length + 2}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    No records found.
                  </td>
                </tr>
              ) : (
                filteredRows.map((item, index) => (
                  <tr
                    key={item.id}
                    className="hover:bg-gray-50 transition"
                  >
                    <td className="px-5 py-4 text-gray-500">
                      {index + 1}
                    </td>

                    {currentColumns.map((column) => (
                      <td
                        key={column.key}
                        className="px-5 py-4 text-gray-700 whitespace-nowrap"
                      >
                        {column.render
                          ? column.render(item)
                          : item[column.key] ?? "-"}
                      </td>
                    ))}

                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          item.is_active
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {item.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}

// Reusable summary card.
function SummaryCard({ title, value, color = "text-gray-900" }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <p className="text-sm text-gray-500">{title}</p>

      <p className={`text-2xl font-bold mt-2 ${color}`}>
        {value}
      </p>
    </div>
  );
}
