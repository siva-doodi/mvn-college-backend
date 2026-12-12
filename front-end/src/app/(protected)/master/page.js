"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import useMasterData from "@/hooks/master/useMasterData";
import {
  getSubjectTypes,
  createSubjectType,
} from "@/services/master/masterService";
import {
  RefreshCw,
  Plus,
  Search,
  Edit2,
  Power,
  X,
  Database,
  Building2,
  CheckCircle2,
  XCircle,
} from "lucide-react";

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
      render: (item) => item.department?.name || "-",
    },
    { key: "degree_type", label: "Degree Type" },
    { key: "duration_years", label: "Duration (Years)" },
  ],
  sessions: [
    { key: "session_name", label: "Academic Session" },
    { key: "start_date", label: "Start Date" },
    { key: "end_date", label: "End Date" },
    {
      key: "is_current",
      label: "Current Session",
      render: (item) => (item.is_current ? "Yes" : "No"),
    },
  ],
  semesters: [
    {
      key: "program",
      label: "Degree Program",
      render: (item) => item.program?.program_name || "-",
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
      render: (item) => item.semester?.semester_name || "-",
    },
    {
      key: "program",
      label: "Program",
      render: (item) =>
        item.semester?.program?.program_name || "-",
    },
    { key: "subject_type", label: "Subject Type" },
  ],
};

const getSemesterOptions = (program, selectedYear) => {
  if (!program || !selectedYear) return [];

  const perYear = Number(program.semesters_per_year || 2);
  const year = Number(selectedYear);

  return Array.from({ length: perYear }, (_, index) => {
    const number = (year - 1) * perYear + index + 1;

    return {
      value: number,
      label: `Semester ${number}`,
    };
  }).filter(
    (option) =>
      option.value <= Number(program.total_semesters || Infinity)
  );
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const getFormFields = (tab, data) => {
  const activeDepartments = data.departments.filter(
    (item) => item.is_active
  );

  const activePrograms = data.programs.filter(
    (item) => item.is_active
  );

  const activeSemesters = data.semesters.filter(
    (item) => item.is_active
  );

  switch (tab) {
    case "departments":
      return [
        {
          name: "name",
          label: "Department Name",
          placeholder: "Example: Computer Science",
          required: true,
        },
        {
          name: "department_code",
          label: "Department Code",
          placeholder: "Example: CSE",
          required: true,
        },
        {
          name: "description",
          label: "Description",
          type: "textarea",
          placeholder: "Enter department description",
        },
      ];

    case "programs":
      return [
        {
          name: "department_id",
          label: "Department",
          type: "select",
          valueType: "number",
          required: true,
          options: activeDepartments.map((item) => ({
            value: item.id,
            label: `${item.name} (${item.department_code})`,
          })),
        },
        {
          name: "program_name",
          label: "Program Name",
          placeholder: "Example: B.Sc Computer Science",
          required: true,
        },
        {
          name: "program_code",
          label: "Program Code",
          placeholder: "Example: BSC-CS",
          required: true,
        },
        {
          name: "degree_type",
          label: "Degree Type",
          placeholder: "Example: UG / PG",
          required: true,
        },
        {
          name: "duration_years",
          label: "Duration (Years)",
          type: "number",
          min: 1,
          defaultValue: 3,
          required: true,
        },
        {
          name: "semesters_per_year",
          label: "Semesters Per Year",
          type: "number",
          min: 1,
          defaultValue: 2,
          required: true,
        },
        {
          name: "total_semesters",
          label: "Total Semesters",
          type: "number",
          min: 1,
          defaultValue: 6,
          required: true,
        },
        {
          name: "description",
          label: "Description",
          type: "textarea",
        },
      ];

    case "sessions":
      return [
        {
          name: "session_name",
          label: "Academic Session",
          placeholder: "Example: 2026-2027",
          required: true,
        },
        {
          name: "start_date",
          label: "Start Date",
          type: "date",
          required: true,
        },
        {
          name: "end_date",
          label: "End Date",
          type: "date",
          required: true,
        },
        {
          name: "is_current",
          label: "Is Current Session?",
          type: "select",
          valueType: "boolean",
          defaultValue: "false",
          required: true,
          options: [
            { value: "true", label: "Yes" },
            { value: "false", label: "No" },
          ],
        },
      ];

    case "semesters":
      return [
        {
          name: "program_id",
          label: "Degree Program",
          type: "select",
          valueType: "number",
          createOnly: true,
          required: true,
          options: activePrograms.map((item) => ({
            value: item.id,
            label: `${item.program_name} (${item.program_code})`,
          })),
        },
        {
          name: "year_number",
          label: "Year",
          type: "select",
          valueType: "number",
          required: true,
          options: [],
        },
        {
          name: "semester_number",
          label: "Semester Number",
          type: "select",
          valueType: "number",
          required: true,
          options: [],
        },
        {
          name: "semester_name",
          label: "Semester Name",
          placeholder: "Example: First Year - Semester 1",
          required: true,
        },
      ];

    case "subjects":
      return [
        {
          name: "semester_id",
          label: "Semester",
          type: "select",
          valueType: "number",
          createOnly: true,
          required: true,
          options: activeSemesters.map((item) => ({
            value: item.id,
            label:
              `${item.program?.program_name || "Program"} - ` +
              item.semester_name,
          })),
        },
        {
          name: "subject_code",
          label: "Subject Code",
          placeholder: "Example: CS101",
          required: true,
        },
        {
          name: "subject_name",
          label: "Subject Name",
          placeholder: "Example: Programming in C",
          required: true,
        },
        {
          name: "subject_type",
          label: "Subject Type",
          type: "select",
          required: true,
          options: data.subjectTypes.map((item) => ({
            value: item.type_name,
            label: item.type_name,
          })),
        },
      ];

    default:
      return [];
  }
};

export default function MasterPage({ embedded = false } = {}) {
  const {
    masterData,
    loading,
    saving,
    error,
    actionError,
    refresh,
    saveRecord,
    changeStatus,
  } = useMasterData();

  const [activeTab, setActiveTab] = useState("departments");
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [formError, setFormError] = useState("");

  // Dynamic Subject Types
  const [subjectTypes, setSubjectTypes] = useState([]);
  const [typesLoading, setTypesLoading] = useState(false);
  const [typesError, setTypesError] = useState("");

  const [showAddType, setShowAddType] = useState(false);
  const [newTypeName, setNewTypeName] = useState("");
  const [typeSaving, setTypeSaving] = useState(false);
  const [typeFormError, setTypeFormError] = useState("");

  const [subjectFilters, setSubjectFilters] = useState({
    program_id: "",
    year_number: "",
    semester_id: "",
  });

  const [semesterFilters, setSemesterFilters] = useState({
    program_id: "",
    year_number: "",
    semester_number: "",
  });

  const fetchTypes = useCallback(async () => {
    setTypesLoading(true);
    setTypesError("");

    try {
      const response = await getSubjectTypes();

      if (response?.success === false) {
        throw new Error(
          response.message || "Unable to load Subject Types"
        );
      }

      const types = Array.isArray(response?.data)
        ? response.data
        : [];

      setSubjectTypes(types);
      return types;
    } catch (err) {
      setTypesError(
        getErrorMessage(err, "Unable to load Subject Types")
      );
      throw err;
    } finally {
      setTypesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "subjects") {
      fetchTypes().catch(() => {});
    }
  }, [activeTab, fetchTypes]);

  const data = useMemo(
    () => ({
      departments: masterData?.departments || [],
      programs: masterData?.programs || [],
      academicSessions: masterData?.academicSessions || [],
      semesters: masterData?.semesters || [],
      subjects: masterData?.subjects || [],
      subjectTypes,
    }),
    [masterData, subjectTypes]
  );

  const rowsByTab = {
    departments: data.departments,
    programs: data.programs,
    sessions: data.academicSessions,
    semesters: data.semesters,
    subjects: data.subjects,
  };

  const columns = COLUMNS[activeTab] || [];

  const formFields = useMemo(
    () => getFormFields(activeTab, data),
    [activeTab, data]
  );

  const selectedProgram = data.programs.find(
    (program) =>
      Number(program.id) ===
      Number(formValues.program_id || editingItem?.program_id)
  );

  const yearOptions = selectedProgram
    ? Array.from(
        {
          length: Number(selectedProgram.duration_years || 0),
        },
        (_, index) => ({
          value: index + 1,
          label: `Year ${index + 1}`,
        })
      )
    : [];

  const semesterOptions = getSemesterOptions(
    selectedProgram,
    formValues.year_number
  );

  const dynamicFormFields = formFields.map((field) => {
    if (activeTab !== "semesters") return field;

    if (field.name === "year_number") {
      return { ...field, options: yearOptions };
    }

    if (field.name === "semester_number") {
      return { ...field, options: semesterOptions };
    }

    return field;
  });

  const visibleFields = editingItem
    ? dynamicFormFields.filter((field) => !field.createOnly)
    : dynamicFormFields;

  // ---------- SUBJECT FILTER HELPERS ----------
  const filterProgram = data.programs.find(
    (program) =>
      Number(program.id) === Number(subjectFilters.program_id)
  );

  const filterYearOptions = filterProgram
    ? Array.from(
        {
          length: Number(filterProgram.duration_years || 0),
        },
        (_, index) => ({
          value: index + 1,
          label: `Year ${index + 1}`,
        })
      )
    : [];

  const filterSemesterOptions = data.semesters.filter((semester) => {
    if (!subjectFilters.program_id) return false;

    const programId =
      semester.program_id ?? semester.program?.id;

    if (
      Number(programId) !== Number(subjectFilters.program_id)
    ) {
      return false;
    }

    if (
      subjectFilters.year_number &&
      Number(semester.year_number) !==
        Number(subjectFilters.year_number)
    ) {
      return false;
    }

    return true;
  });

  // ---------- SEMESTER FILTER HELPERS ----------
  const semesterFilterProgram = data.programs.find(
    (program) =>
      Number(program.id) === Number(semesterFilters.program_id)
  );

  const semesterFilterYearOptions = semesterFilterProgram
    ? Array.from(
        {
          length: Number(semesterFilterProgram.duration_years || 0),
        },
        (_, index) => ({
          value: index + 1,
          label: `Year ${index + 1}`,
        })
      )
    : [];

  const semesterNumberOptions = useMemo(() => {
    if (!semesterFilterProgram) return [];

    const perYear = Number(
      semesterFilterProgram.semesters_per_year || 2
    );
    const totalSemesters = Number(
      semesterFilterProgram.total_semesters || 0
    );

    if (semesterFilters.year_number) {
      const year = Number(semesterFilters.year_number);
      const start = (year - 1) * perYear + 1;
      const end = Math.min(year * perYear, totalSemesters);

      return Array.from(
        { length: Math.max(0, end - start + 1) },
        (_, index) => {
          const value = start + index;
          return { value, label: `Semester ${value}` };
        }
      );
    }

    return Array.from({ length: totalSemesters }, (_, index) => {
      const value = index + 1;
      return { value, label: `Semester ${value}` };
    });
  }, [
    semesterFilterProgram,
    semesterFilters.year_number,
  ]);

  // ---------- ROW FILTERING ----------
  const currentRows =
    activeTab === "subjects"
      ? data.subjects.filter((subject) => {
          const semester = subject.semester;

          if (!semester) return false;

          const programId =
            semester.program_id ?? semester.program?.id;

          const semesterId =
            subject.semester_id ?? semester.id;

          if (
            subjectFilters.program_id &&
            Number(programId) !==
              Number(subjectFilters.program_id)
          ) {
            return false;
          }

          if (
            subjectFilters.year_number &&
            Number(semester.year_number) !==
              Number(subjectFilters.year_number)
          ) {
            return false;
          }

          if (
            subjectFilters.semester_id &&
            Number(semesterId) !==
              Number(subjectFilters.semester_id)
          ) {
            return false;
          }

          return true;
        })
      : activeTab === "semesters"
        ? data.semesters.filter((semester) => {
            const programId =
              semester.program_id ?? semester.program?.id;

            if (
              semesterFilters.program_id &&
              Number(programId) !==
                Number(semesterFilters.program_id)
            ) {
              return false;
            }

            if (
              semesterFilters.year_number &&
              Number(semester.year_number) !==
                Number(semesterFilters.year_number)
            ) {
              return false;
            }

            if (
              semesterFilters.semester_number &&
              Number(semester.semester_number) !==
                Number(semesterFilters.semester_number)
            ) {
              return false;
            }

            return true;
          })
        : rowsByTab[activeTab] || [];

  const filteredRows = currentRows.filter((item) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return columns.some((column) => {
      const value = column.render
        ? column.render(item)
        : item[column.key];

      return String(value ?? "")
        .toLowerCase()
        .includes(query);
    });
  });

  const allRecords = Object.values(rowsByTab).flat();

  const totalRecords = allRecords.length;

  const activeRecords = allRecords.filter(
    (item) => item.is_active
  ).length;

  const inactiveRecords = totalRecords - activeRecords;

  const resetTypeForm = () => {
    setShowAddType(false);
    setNewTypeName("");
    setTypeFormError("");
  };

  const handleRefresh = async () => {
    await refresh();

    if (activeTab === "subjects") {
      await fetchTypes().catch(() => {});
    }
  };

  const handleAdd = () => {
    setEditingItem(null);
    setFormError("");
    resetTypeForm();

    const values = {};

    formFields.forEach((field) => {
      values[field.name] = field.defaultValue ?? "";
    });

    if (activeTab === "subjects") {
      const theory = subjectTypes.find(
        (item) => item.type_name === "THEORY"
      );

      values.subject_type =
        theory?.type_name || subjectTypes[0]?.type_name || "";

      fetchTypes()
        .then((types) => {
          setFormValues((previous) => ({
            ...previous,
            subject_type:
              previous.subject_type ||
              types.find((item) => item.type_name === "THEORY")
                ?.type_name ||
              types[0]?.type_name ||
              "",
          }));
        })
        .catch(() => {});
    }

    setFormValues(values);
    setShowModal(true);
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormError("");
    resetTypeForm();

    const values = {};

    formFields.forEach((field) => {
      if (field.type === "date") {
        values[field.name] = item[field.name]
          ? String(item[field.name]).slice(0, 10)
          : "";
      } else if (field.valueType === "boolean") {
        values[field.name] = String(Boolean(item[field.name]));
      } else {
        values[field.name] = item[field.name] ?? "";
      }
    });

    setFormValues(values);
    setShowModal(true);

    if (activeTab === "subjects") {
      fetchTypes().catch(() => {});
    }
  };

  const handleInputChange = (name, value) => {
    setFormValues((previous) => {
      const next = {
        ...previous,
        [name]: value,
      };

      if (activeTab === "semesters") {
        if (name === "program_id") {
          next.year_number = "";
          next.semester_number = "";
          next.semester_name = "";
        }

        if (name === "year_number") {
          next.semester_number = "";
          next.semester_name = "";
        }

        if (name === "semester_number") {
          const year = Number(next.year_number);

          const yearNames = [
            "First",
            "Second",
            "Third",
            "Fourth",
            "Fifth",
            "Sixth",
          ];

          const yearLabel =
            yearNames[year - 1] || `Year ${year}`;

          next.semester_name =
            `${yearLabel} Year - Semester ${value}`;
        }
      }

      return next;
    });
  };

  // Save new Subject Type without closing the Subject form.
  const handleCreateType = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (typeSaving) return;

    setTypeFormError("");

    const normalizedName = newTypeName.trim().toUpperCase();

    if (!normalizedName) {
      setTypeFormError("Please enter a Subject Type.");
      return;
    }

    if (normalizedName.length > 50) {
      setTypeFormError(
        "Subject Type cannot exceed 50 characters."
      );
      return;
    }

    const exists = subjectTypes.some(
      (item) =>
        item.type_name.toUpperCase() === normalizedName
    );

    if (exists) {
      setTypeFormError("This Subject Type already exists.");
      return;
    }

    setTypeSaving(true);

    try {
      const response = await createSubjectType({
        type_name: normalizedName,
      });

      if (response?.success === false) {
        throw new Error(
          response.message || "Unable to create Subject Type"
        );
      }

      // Read the saved list from MySQL, not a local-only option.
      const updatedTypes = await fetchTypes();

      const savedType = updatedTypes.find(
        (item) =>
          item.type_name.toUpperCase() === normalizedName
      );

      if (!savedType) {
        throw new Error(
          "Type was created, but could not be loaded. Refresh and try again."
        );
      }

      setFormValues((previous) => ({
        ...previous,
        subject_type: savedType.type_name,
      }));

      resetTypeForm();
    } catch (err) {
      setTypeFormError(
        getErrorMessage(err, "Unable to create Subject Type")
      );
    } finally {
      setTypeSaving(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving || typeSaving) return;

    setFormError("");

    try {
      const payload = {};

      visibleFields.forEach((field) => {
        let value = formValues[field.name];

        if (value === undefined) return;

        if (
          (field.type === "number" ||
            field.valueType === "number") &&
          value !== ""
        ) {
          value = Number(value);
        }

        if (field.valueType === "boolean") {
          value = value === true || value === "true";
        }

        payload[field.name] = value;
      });

      if (activeTab === "subjects") {
        const selectedType = String(
          payload.subject_type || ""
        ).trim().toUpperCase();

        if (!selectedType) {
          setFormError("Please select a Subject Type.");
          return;
        }

        const validType = subjectTypes.some(
          (item) =>
            item.type_name.toUpperCase() === selectedType
        );

        if (!validType) {
          setFormError(
            "Invalid Subject Type. Refresh the list and try again."
          );
          return;
        }

        payload.subject_type = selectedType;

        // Compatibility with the existing Subject model.
        // These are NOT actual examination configurations.
        if (!editingItem) {
          payload.credits = 0;
          payload.max_marks = 100;
          payload.min_pass_marks = 35;
        }
      }

      await saveRecord(
        activeTab,
        editingItem?.id || null,
        payload
      );

      setShowModal(false);
      setEditingItem(null);
      setFormValues({});
      resetTypeForm();
    } catch (err) {
      setFormError(
        getErrorMessage(err, "Unable to save record")
      );
    }
  };

  const handleStatusChange = async (item) => {
    const nextStatus = !item.is_active;

    const action = nextStatus
      ? "activate"
      : "deactivate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} this record?`
      )
    ) {
      return;
    }

    try {
      await changeStatus(
        activeTab,
        item.id,
        nextStatus
      );
    } catch (err) {
      console.error("Status update failed:", err);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearch("");
    setShowModal(false);
    setEditingItem(null);
    setFormError("");
    resetTypeForm();

    setSubjectFilters({
      program_id: "",
      year_number: "",
      semester_id: "",
    });

    setSemesterFilters({
      program_id: "",
      year_number: "",
      semester_number: "",
    });
  };

  const currentTabLabel =
    TABS.find((tab) => tab.key === activeTab)?.label ||
    "Master Data";

  const singularLabel = {
    departments: "Department",
    programs: "Degree Program",
    sessions: "Academic Session",
    semesters: "Semester",
    subjects: "Subject",
  }[activeTab];

  const closeModal = () => {
    if (saving || typeSaving) return;

    setShowModal(false);
    resetTypeForm();
  };

  return (
    <div
  className={
    embedded
      ? "min-w-0"
      : "min-h-screen bg-[#f5f1e7] p-4 md:p-8"
  }
>
      {/* PAGE HEADER */}
      <div
  className={`mb-5 flex flex-col gap-3 sm:flex-row sm:items-center ${
    embedded ? "sm:justify-end" : "sm:justify-between"
  }`}
>
       {!embedded && (
  <div>
    <h1 className="text-3xl font-extrabold tracking-tight text-[#075e59]">
      Master Data
    </h1>

    <p className="mt-1 text-sm font-medium text-slate-500">
      Manage departments, programs, academic sessions,
      semesters and subjects.
    </p>
  </div>
)}

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading || typesLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#075e59] shadow-sm ring-1 ring-[#075e59]/10 hover:bg-[#075e59] hover:text-white disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={
              loading || typesLoading ? "animate-spin" : ""
            }
          />
          {loading || typesLoading
            ? "Refreshing..."
            : "Refresh Data"}
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
          {error}

          <button
            type="button"
            onClick={handleRefresh}
            className="ml-3 font-bold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}
{!embedded && (
  <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

    <SummaryCard
      title="Total Records"
      value={totalRecords}
      icon={Database}
    />

    <SummaryCard
      title="Departments"
      value={data.departments.length}
      icon={Building2}
    />

    <SummaryCard
      title="Active Records"
      value={activeRecords}
      icon={CheckCircle2}
    />

    <SummaryCard
      title="Inactive Records"
      value={inactiveRecords}
      icon={XCircle}
    />

  </div>
)}

      {/* TABS */}
      <div className="mb-6 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-[#075e59]/10">
        <div className="flex min-w-max gap-1">
          {TABS.map((tab) => {
            const selected = activeTab === tab.key;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabChange(tab.key)}
                className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition ${
                  selected
                    ? "bg-[#075e59] text-white shadow-md"
                    : "text-slate-600 hover:bg-[#f5f1e7]"
                }`}
              >
                {tab.label}

                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] ${
                    selected
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {rowsByTab[tab.key]?.length || 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TABLE CONTAINER */}
      <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-[#075e59]/10">
        <div className="border-b border-[#075e59]/10 p-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-[#075e59]">
                {currentTabLabel}
              </h2>

              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
                {filteredRows.length} records found
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder={`Search ${currentTabLabel.toLowerCase()}...`}
                  className="w-full rounded-xl border border-slate-200 bg-[#f5f1e7]/50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#075e59] sm:w-72"
                />
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#075e59] px-5 py-2.5 text-sm font-bold text-white shadow-md hover:bg-[#054a46]"
              >
                <Plus size={18} />
                Add {singularLabel}
              </button>
            </div>
          </div>

          {/* SUBJECT FILTERS */}
          {activeTab === "subjects" && (
            <div className="mt-5 flex flex-wrap gap-2">
              <select
                value={subjectFilters.program_id}
                onChange={(event) =>
                  setSubjectFilters({
                    program_id: event.target.value,
                    year_number: "",
                    semester_id: "",
                  })
                }
                className="rounded-xl border border-slate-200 bg-[#f5f1e7]/50 px-3 py-2.5 text-sm outline-none focus:border-[#075e59]"
              >
                <option value="">All Programs</option>

                {data.programs.map((program) => (
                  <option
                    key={program.id}
                    value={program.id}
                  >
                    {program.program_name}
                  </option>
                ))}
              </select>

              <select
                value={subjectFilters.year_number}
                disabled={!subjectFilters.program_id}
                onChange={(event) =>
                  setSubjectFilters((previous) => ({
                    ...previous,
                    year_number: event.target.value,
                    semester_id: "",
                  }))
                }
                className="rounded-xl border border-slate-200 bg-[#f5f1e7]/50 px-3 py-2.5 text-sm outline-none focus:border-[#075e59] disabled:opacity-50"
              >
                <option value="">All Years</option>

                {filterYearOptions.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>

              <select
                value={subjectFilters.semester_id}
                disabled={!subjectFilters.program_id}
                onChange={(event) =>
                  setSubjectFilters((previous) => ({
                    ...previous,
                    semester_id: event.target.value,
                  }))
                }
                className="rounded-xl border border-slate-200 bg-[#f5f1e7]/50 px-3 py-2.5 text-sm outline-none focus:border-[#075e59] disabled:opacity-50"
              >
                <option value="">All Semesters</option>

                {filterSemesterOptions.map((semester) => (
                  <option
                    key={semester.id}
                    value={semester.id}
                  >
                    {semester.semester_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* SEMESTER FILTERS */}
          {activeTab === "semesters" && (
            <div className="mt-5 flex flex-wrap gap-2">
              <select
                value={semesterFilters.program_id}
                onChange={(event) =>
                  setSemesterFilters({
                    program_id: event.target.value,
                    year_number: "",
                    semester_number: "",
                  })
                }
                className="rounded-xl border border-slate-200 bg-[#f5f1e7]/50 px-3 py-2.5 text-sm outline-none focus:border-[#075e59]"
              >
                <option value="">All Programs</option>

                {data.programs.map((program) => (
                  <option
                    key={program.id}
                    value={program.id}
                  >
                    {program.program_name}
                  </option>
                ))}
              </select>

              <select
                value={semesterFilters.year_number}
                disabled={!semesterFilters.program_id}
                onChange={(event) =>
                  setSemesterFilters((previous) => ({
                    ...previous,
                    year_number: event.target.value,
                    semester_number: "",
                  }))
                }
                className="rounded-xl border border-slate-200 bg-[#f5f1e7]/50 px-3 py-2.5 text-sm outline-none focus:border-[#075e59] disabled:opacity-50"
              >
                <option value="">All Years</option>

                {semesterFilterYearOptions.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>

              <select
                value={semesterFilters.semester_number}
                disabled={!semesterFilters.program_id}
                onChange={(event) =>
                  setSemesterFilters((previous) => ({
                    ...previous,
                    semester_number: event.target.value,
                  }))
                }
                className="rounded-xl border border-slate-200 bg-[#f5f1e7]/50 px-3 py-2.5 text-sm outline-none focus:border-[#075e59] disabled:opacity-50"
              >
                <option value="">All Semesters</option>

                {semesterNumberOptions.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>

              {(semesterFilters.program_id ||
                semesterFilters.year_number ||
                semesterFilters.semester_number) && (
                <button
                  type="button"
                  onClick={() =>
                    setSemesterFilters({
                      program_id: "",
                      year_number: "",
                      semester_number: "",
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  <X size={14} />
                  Clear Filters
                </button>
              )}
            </div>
          )}
        </div>

        {actionError && (
          <div className="border-b border-rose-100 bg-rose-50 px-6 py-3 text-sm text-rose-700">
            {actionError}
          </div>
        )}

        {/* TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#f5f1e7]/60 text-xs font-extrabold uppercase tracking-wider text-[#075e59]">
              <tr>
                <th className="px-6 py-5">#</th>

                {columns.map((column) => (
                  <th
                    key={column.key}
                    className="whitespace-nowrap px-6 py-5"
                  >
                    {column.label}
                  </th>
                ))}

                <th className="px-6 py-5">Status</th>
                <th className="px-6 py-5 text-right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#075e59]/5">
              {loading ? (
                <tr>
                  <td
                    colSpan={columns.length + 3}
                    className="px-6 py-16 text-center text-slate-500"
                  >
                    <RefreshCw
                      size={28}
                      className="mx-auto mb-3 animate-spin text-[#075e59]"
                    />
                    Loading master data...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + 3}
                    className="px-6 py-16 text-center"
                  >
                    <p className="text-lg font-bold text-slate-700">
                      No {currentTabLabel.toLowerCase()} found
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      Add a new record to get started.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredRows.map((item, index) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-[#f5f1e7]/40"
                  >
                    <td className="px-6 py-4 font-semibold text-slate-400">
                      {index + 1}
                    </td>

                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className="whitespace-nowrap px-6 py-4 font-medium text-slate-700"
                      >
                        {column.render
                          ? column.render(item)
                          : item[column.key] ?? "-"}
                      </td>
                    ))}

                    <td className="px-6 py-4">
                      <StatusBadge active={item.is_active} />
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleEdit(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#f5f1e7] px-3 py-1.5 text-xs font-bold text-[#075e59] hover:bg-[#075e59] hover:text-white disabled:opacity-50"
                        >
                          <Edit2 size={14} />
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            handleStatusChange(item)
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-50 ${
                            item.is_active
                              ? "bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white"
                              : "bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white"
                          }`}
                        >
                          <Power size={14} />
                          {item.is_active
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT MODAL */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#075e59]/40 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between rounded-t-[2rem] border-b border-[#075e59]/10 bg-[#f5f1e7] px-8 py-6">
              <div>
                <h2 className="text-2xl font-extrabold text-[#075e59]">
                  {editingItem
                    ? `Edit ${singularLabel}`
                    : `Add ${singularLabel}`}
                </h2>

                <p className="mt-1 text-sm font-medium text-slate-500">
                  Enter the details below to save changes.
                </p>
              </div>

              <button
                type="button"
                disabled={saving || typeSaving}
                onClick={closeModal}
                className="rounded-full bg-white p-2 text-slate-400 shadow-sm hover:text-rose-600 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {visibleFields.map((field) => {
                  const disabled =
                    activeTab === "semesters" &&
                    ((field.name === "year_number" &&
                      !selectedProgram) ||
                      (field.name === "semester_number" &&
                        !formValues.year_number));

                  const isSubjectType =
                    activeTab === "subjects" &&
                    field.name === "subject_type";

                  return (
                    <div
                      key={field.name}
                      className={
                        field.type === "textarea"
                          ? "md:col-span-2"
                          : ""
                      }
                    >
                      <label className="mb-2 block text-sm font-bold text-[#075e59]">
                        {field.label}

                        {field.required && (
                          <span className="ml-1 text-rose-500">
                            *
                          </span>
                        )}
                      </label>

                      {field.type === "textarea" ? (
                        <textarea
                          rows={3}
                          value={formValues[field.name] ?? ""}
                          onChange={(event) =>
                            handleInputChange(
                              field.name,
                              event.target.value
                            )
                          }
                          placeholder={field.placeholder || ""}
                          required={field.required}
                          className="w-full rounded-xl border border-[#075e59]/20 bg-[#f5f1e7]/30 px-4 py-3 text-sm outline-none focus:border-[#075e59]"
                        />
                      ) : field.type === "select" ? (
                        <div>
                          <div
                            className={
                              isSubjectType
                                ? "flex items-center gap-2"
                                : ""
                            }
                          >
                            <select
                              value={
                                formValues[field.name] ?? ""
                              }
                              onChange={(event) =>
                                handleInputChange(
                                  field.name,
                                  event.target.value
                                )
                              }
                              disabled={
                                disabled ||
                                (isSubjectType &&
                                  (typesLoading || typeSaving))
                              }
                              required={field.required}
                              className="min-w-0 w-full rounded-xl border border-[#075e59]/20 bg-[#f5f1e7]/30 px-4 py-3 text-sm outline-none focus:border-[#075e59] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <option value="">
                                {isSubjectType && typesLoading
                                  ? "Loading Subject Types..."
                                  : `Select ${field.label}`}
                              </option>

                              {isSubjectType &&
                                formValues.subject_type &&
                                !field.options.some(
                                  (option) =>
                                    option.value ===
                                    formValues.subject_type
                                ) && (
                                  <option
                                    value={formValues.subject_type}
                                  >
                                    {formValues.subject_type}
                                  </option>
                                )}

                              {field.options?.map((option) => (
                                <option
                                  key={option.value}
                                  value={option.value}
                                >
                                  {option.label}
                                </option>
                              ))}
                            </select>

                            {isSubjectType && (
                              <button
                                type="button"
                                onClick={() => {
                                  setShowAddType(
                                    (previous) => !previous
                                  );
                                  setTypeFormError("");
                                }}
                                disabled={typeSaving}
                                className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl bg-[#075e59] px-3 py-3 text-xs font-bold text-white hover:bg-[#054a46] disabled:opacity-50"
                              >
                                {showAddType ? (
                                  <X size={16} />
                                ) : (
                                  <Plus size={16} />
                                )}

                                <span className="hidden sm:inline">
                                  {showAddType
                                    ? "Close"
                                    : "Add Type"}
                                </span>
                              </button>
                            )}
                          </div>

                          {isSubjectType && typesError && (
                            <div className="mt-2 text-xs text-rose-600">
                              {typesError}

                              <button
                                type="button"
                                onClick={() =>
                                  fetchTypes().catch(() => {})
                                }
                                className="ml-2 font-bold underline"
                              >
                                Retry
                              </button>
                            </div>
                          )}

                          {/* INLINE CREATE SUBJECT TYPE */}
                          {isSubjectType && showAddType && (
                            <div className="mt-3 rounded-xl border border-[#075e59]/20 bg-[#f5f1e7]/50 p-4">
                              <p className="mb-3 text-sm font-bold text-[#075e59]">
                                Add New Subject Type
                              </p>

                              <input
                                type="text"
                                maxLength={50}
                                value={newTypeName}
                                onChange={(event) => {
                                  setNewTypeName(
                                    event.target.value
                                  );
                                  setTypeFormError("");
                                }}
                                placeholder="Example: WORKSHOP"
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#075e59]"
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.preventDefault();
                                    handleCreateType(event);
                                  }
                                }}
                              />

                              {typeFormError && (
                                <p className="mt-2 text-xs font-semibold text-rose-600">
                                  {typeFormError}
                                </p>
                              )}

                              <div className="mt-3 flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={resetTypeForm}
                                  disabled={typeSaving}
                                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 disabled:opacity-50"
                                >
                                  Cancel
                                </button>

                                <button
                                  type="button"
                                  onClick={handleCreateType}
                                  disabled={
                                    typeSaving ||
                                    !newTypeName.trim()
                                  }
                                  className="inline-flex items-center gap-2 rounded-lg bg-[#075e59] px-4 py-2 text-xs font-bold text-white hover:bg-[#054a46] disabled:opacity-50"
                                >
                                  {typeSaving ? (
                                    <RefreshCw
                                      size={14}
                                      className="animate-spin"
                                    />
                                  ) : (
                                    <Plus size={14} />
                                  )}

                                  {typeSaving
                                    ? "Saving..."
                                    : "Save Type"}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <input
                          type={field.type || "text"}
                          min={field.min}
                          value={formValues[field.name] ?? ""}
                          onChange={(event) =>
                            handleInputChange(
                              field.name,
                              event.target.value
                            )
                          }
                          placeholder={field.placeholder || ""}
                          required={field.required}
                          className="w-full rounded-xl border border-[#075e59]/20 bg-[#f5f1e7]/30 px-4 py-3 text-sm outline-none focus:border-[#075e59]"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {formError && (
                <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">
                  {formError}
                </div>
              )}

              <div className="mt-10 flex justify-end gap-3 border-t border-[#075e59]/10 pt-6">
                <button
                  type="button"
                  disabled={saving || typeSaving}
                  onClick={closeModal}
                  className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    typeSaving ||
                    (activeTab === "subjects" &&
                      (typesLoading ||
                        !!typesError ||
                        !subjectTypes.length))
                  }
                  className="rounded-xl bg-[#075e59] px-8 py-3 text-sm font-bold text-white shadow-md hover:bg-[#054a46] disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingItem
                      ? "Update Record"
                      : "Create Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon: Icon }) {
  return (
    <div className="flex flex-col justify-between rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#075e59]/10">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold text-slate-500">
          {title}
        </p>

        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f5f1e7] text-[#075e59]">
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-4 text-3xl font-extrabold text-[#075e59]">
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
        active
          ? "bg-[#075e59]/10 text-[#075e59]"
          : "bg-slate-100 text-slate-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-[#075e59]" : "bg-slate-400"
        }`}
      />

      {active ? "Active" : "Inactive"}
    </span>
  );
}