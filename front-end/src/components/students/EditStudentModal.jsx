"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  X,
  UserRound,
  Upload,
  Loader2,
  Save,
  GraduationCap,
  Info,
  Users,
  MapPin,
  AlertCircle,
} from "lucide-react";

import {
  updateStudent,
  getStudentAcademicMasterData,
  getStudentImageUrl,
} from "@/services/students/studentService";

const emptyForm = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  date_of_birth: "",
  gender: "",

  roll_number: "",
  registration_number: "",
  department_id: "",
  program_id: "",
  academic_session_id: "",
  regulation_id: "",
  current_year: "",
  semester_id: "",
  section_id: "",
  admission_date: "",

  father_name: "",
  mother_name: "",
  guardian_phone: "",
  emergency_contact: "",
  address: "",
};

const emptyMaster = {
  departments: [],
  programs: [],
  sessions: [],
  regulations: [],
  semesters: [],
  sections: [],
  programRegulations: [],
};

const academicKeys = [
  "department_id",
  "program_id",
  "academic_session_id",
  "regulation_id",
  "current_year",
  "semester_id",
  "section_id",
];

const inputClass =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";

const str = (value) => String(value ?? "");

const dateValue = (value) =>
  value ? String(value).slice(0, 10) : "";

const sameId = (a, b) =>
  str(a) === str(b);

const active = (item) =>
  item.is_active === undefined ||
  Number(item.is_active) === 1;

function FormField({
  label,
  name,
  value,
  onChange,
  type = "text",
  placeholder = "",
  required = false,
  maxLength,
  disabled = false,
}) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={`edit-${name}`}
        className="mb-1.5 block text-xs font-semibold text-slate-600"
      >
        {label}

        {required && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}
      </label>

      <input
        id={`edit-${name}`}
        name={name}
        type={type}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        maxLength={maxLength}
        disabled={disabled}
        className={inputClass}
      />
    </div>
  );
}

function SelectField({
  label,
  name,
  value,
  onChange,
  options = [],
  placeholder = "Select option",
  required = false,
  disabled = false,
}) {
  const currentValue = str(value);

  const hasCurrentValue = options.some(
    (item) =>
      str(item.value) === currentValue
  );

  return (
    <div className="min-w-0">
      <label
        htmlFor={`edit-${name}`}
        className="mb-1.5 block text-xs font-semibold text-slate-600"
      >
        {label}

        {required && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}
      </label>

      <select
        id={`edit-${name}`}
        name={name}
        value={currentValue}
        onChange={onChange}
        required={required}
        disabled={disabled}
        className={inputClass}
      >
        <option value="">
          {placeholder}
        </option>

        {currentValue && !hasCurrentValue && (
          <option value={currentValue} disabled>
            Existing selection ({currentValue})
          </option>
        )}

        {options.map((item) => (
          <option
            key={item.value}
            value={item.value}
          >
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function SectionTitle({
  icon: Icon,
  children,
}) {
  return (
    <h3 className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-2.5 text-sm font-bold text-[#075e59]">
      {Icon && <Icon size={17} />}
      {children}
    </h3>
  );
}

export default function EditStudentModal({
  student,
  isOpen,
  onClose,
  onUpdated,
}) {
  const fileInputRef = useRef(null);
  const originalFormRef = useRef(emptyForm);

  const [form, setForm] =
    useState(emptyForm);

  const [master, setMaster] =
    useState(emptyMaster);

  const [masterLoading, setMasterLoading] =
    useState(false);

  const [masterError, setMasterError] =
    useState("");

  const [imageFile, setImageFile] =
    useState(null);

  const [imagePreview, setImagePreview] =
    useState("");

  const [imageFailed, setImageFailed] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  // Confirmation Modal State
  const [showConfirm, setShowConfirm] = useState(false);

  // ==========================================
  // INITIALIZE STUDENT
  // ==========================================

  useEffect(() => {
    if (!student || !isOpen) return;

    const academic = {
      ...student,
      ...(student.academic || {}),
    };

    const initial = {
      first_name: str(student.first_name),
      last_name: str(student.last_name),
      email: str(student.email),
      phone: str(student.phone),

      date_of_birth:
        dateValue(student.date_of_birth),

      gender: str(student.gender).toUpperCase(),

      roll_number:
        str(student.roll_number),

      registration_number:
        str(student.registration_number),

      department_id:
        str(academic.department_id),

      program_id:
        str(academic.program_id),

      academic_session_id:
        str(academic.academic_session_id),

      regulation_id:
        str(academic.regulation_id),

      current_year:
        str(academic.current_year),

      semester_id:
        str(academic.semester_id),

      section_id:
        str(academic.section_id),

      admission_date:
        dateValue(student.admission_date),

      father_name:
        str(student.father_name),

      mother_name:
        str(student.mother_name),

      guardian_phone:
        str(student.guardian_phone),

      emergency_contact:
        str(student.emergency_contact),

      address:
        str(student.address),
    };

    setForm(initial);
    originalFormRef.current = initial;

    setImageFile(null);

    setImagePreview(
      getStudentImageUrl(student.profile_image)
    );

    setImageFailed(false);
    setError("");
    setShowConfirm(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [student, isOpen]);

  // ==========================================
  // FETCH ACADEMIC MASTER DATA
  // ==========================================

  useEffect(() => {
    if (!isOpen || !student) return;

    const controller = new AbortController();

    setMasterLoading(true);
    setMasterError("");
    setMaster(emptyMaster);

    getStudentAcademicMasterData({
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return;

        setMaster(data);

        // Resolve semester ID for older student records.

        const original = originalFormRef.current;

        if (!original.semester_id) {
          const match = data.semesters.find(
            (item) =>
              sameId(
                item.program_id,
                original.program_id
              ) &&
              sameId(
                item.year_number,
                original.current_year
              ) &&
              sameId(
                item.semester_number,
                student.current_semester
              )
          );

          if (match) {
            const semesterId = str(match.id);

            originalFormRef.current = {
              ...original,
              semester_id: semesterId,
            };

            setForm((previous) => ({
              ...previous,
              semester_id: semesterId,
            }));
          }
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;

        setMasterError(
          err.message ||
          "Unable to load academic information."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setMasterLoading(false);
        }
      });

    return () => controller.abort();
  }, [isOpen, student]);

  // ==========================================
  // CLEANUP IMAGE PREVIEW
  // ==========================================

  useEffect(() => {
    return () => {
      if (imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // ==========================================
  // MODAL SCROLL CONTROL
  // ==========================================

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event) => {
      if (event.key === "Escape" && !saving && !showConfirm) {
        onClose?.();
      }
    };

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [isOpen, saving, onClose, showConfirm]);

  if (!isOpen || !student) return null;

  const academic = {
    ...student,
    ...(student.academic || {}),
  };

  // ==========================================
  // DYNAMIC DROPDOWN OPTIONS
  // ==========================================

  const departments =
    master.departments.filter(active);

  const programs = master.programs.filter(
    (item) =>
      active(item) &&
      sameId(
        item.department_id,
        form.department_id
      )
  );

  const mappings =
    master.programRegulations.filter(
      (item) =>
        active(item) &&
        sameId(
          item.program_id,
          form.program_id
        )
    );

  const sessions = master.sessions.filter(
    (item) =>
      active(item) &&
      mappings.some((mapping) =>
        sameId(
          mapping.academic_session_id,
          item.id
        )
      )
  );

  const regulations =
    master.regulations.filter(
      (item) =>
        active(item) &&
        mappings.some(
          (mapping) =>
            sameId(
              mapping.academic_session_id,
              form.academic_session_id
            ) &&
            sameId(
              mapping.regulation_id,
              item.id
            )
        )
    );

  const programSemesters =
    master.semesters.filter(
      (item) =>
        active(item) &&
        sameId(
          item.program_id,
          form.program_id
        )
    );

  const years = [
    ...new Set(
      programSemesters.map(
        (item) => Number(item.year_number)
      )
    ),
  ]
    .filter((year) => year > 0)
    .sort((a, b) => a - b);

  const semesters =
    programSemesters.filter(
      (item) =>
        sameId(
          item.year_number,
          form.current_year
        )
    );

  const sections = master.sections.filter(
    (item) =>
      active(item) &&
      sameId(
        item.program_id,
        form.program_id
      )
  );

  const toOptions = (items, labelKey) =>
    items.map((item) => ({
      value: str(item.id),
      label: item[labelKey],
    }));

  const academicChanged = academicKeys.some(
    (key) =>
      str(form[key]) !==
      str(originalFormRef.current[key])
  );

  const academicDisabled =
    saving ||
    masterLoading ||
    Boolean(masterError);

  // ==========================================
  // HANDLE FIELD CHANGES
  // ==========================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setError("");

    setForm((previous) => {
      const next = {
        ...previous,
        [name]: value,
      };

      if (name === "department_id") {
        next.program_id = "";
        next.academic_session_id = "";
        next.regulation_id = "";
        next.current_year = "";
        next.semester_id = "";
        next.section_id = "";
      }

      if (name === "program_id") {
        next.academic_session_id = "";
        next.regulation_id = "";
        next.current_year = "";
        next.semester_id = "";
        next.section_id = "";
      }

      if (name === "academic_session_id") {
        next.regulation_id = "";
      }

      if (name === "current_year") {
        next.semester_id = "";
      }

      return next;
    });
  };

  // ==========================================
  // IMAGE UPLOAD
  // ==========================================

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError(
        "Please select a JPG, PNG or WEBP image."
      );

      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError(
        "Image size must not exceed 5 MB."
      );

      event.target.value = "";
      return;
    }

    setError("");
    setImageFile(file);
    setImageFailed(false);

    setImagePreview(
      URL.createObjectURL(file)
    );
  };

  // ==========================================
  // ACTUAL SAVE LOGIC
  // ==========================================

  const executeSave = async () => {
    setShowConfirm(false);
    setSaving(true);
    setError("");

    try {
      const formData = new FormData();

      Object.entries(form).forEach(
        ([key, value]) => {
          if (
            academicKeys.includes(key) &&
            !academicChanged
          ) {
            return;
          }

          if (
            key === "admission_date" &&
            !value &&
            !originalFormRef.current.admission_date
          ) {
            return;
          }

          formData.append(
            key,
            String(value ?? "").trim()
          );
        }
      );

      if (imageFile) {
        formData.append(
          "profile_image",
          imageFile
        );
      }

      const response = await updateStudent(
        student.id,
        formData
      );

      if (!response?.success) {
        throw new Error(
          response?.message ||
          "Unable to update student."
        );
      }

      if (onUpdated) {
        await onUpdated(response.data);
      } else {
        onClose?.();
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to update student."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // SUBMIT VALIDATION
  // ==========================================

  const handleSubmit = (event) => {
    event.preventDefault();

    if (saving) return;

    setError("");

    if (
      !form.first_name.trim() ||
      !form.last_name.trim()
    ) {
      setError(
        "First name and last name are required."
      );
      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.email.trim()
      )
    ) {
      setError("Enter a valid email address.");
      return;
    }

    if (
      !form.roll_number.trim() ||
      !form.registration_number.trim()
    ) {
      setError(
        "Roll number and registration number are required."
      );
      return;
    }

    const phoneFields = [
      ["phone", "Phone number"],
      ["guardian_phone", "Guardian phone"],
      ["emergency_contact", "Emergency contact"],
    ];

    for (const [field, label] of phoneFields) {
      const value = form[field].trim();

      if (
        value &&
        !/^[0-9]{10}$/.test(value)
      ) {
        setError(
          `${label} must be a valid 10-digit number.`
        );
        return;
      }
    }

    if (academicChanged) {
      if (masterLoading || masterError) {
        setError(
          "Academic master data is not available."
        );
        return;
      }

      const requiredFields = [
        ["department_id", "department"],
        ["program_id", "degree program"],
        ["academic_session_id", "academic session"],
        ["regulation_id", "regulation"],
        ["current_year", "student year"],
        ["semester_id", "semester"],
      ];

      for (const [field, label] of requiredFields) {
        if (!form[field]) {
          setError(`Please select ${label}.`);
          return;
        }
      }

      // Show Custom Confirmation Modal instead of window.confirm
      setShowConfirm(true);
      return;
    }

    // If no academic changes, save directly
    executeSave();
  };

  const commonFieldProps = {
    onChange: handleChange,
    disabled: saving,
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-3 sm:p-5"
        onMouseDown={(event) => {
          if (
            event.target === event.currentTarget &&
            !saving &&
            !showConfirm
          ) {
            onClose?.();
          }
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-student-title"
          className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        >
          {/* HEADER */}

          <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2
                id="edit-student-title"
                className="text-lg font-bold text-[#075e59]"
              >
                Edit Student
              </h2>

              <p className="mt-0.5 text-xs text-slate-500">
                Manage personal, academic and family information.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              aria-label="Close"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
            >
              <X size={20} />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">

              {/* PROFILE IMAGE */}

              <div className="flex items-center gap-4 rounded-xl border border-[#075e59]/10 bg-[#075e59]/[0.03] p-4">

                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#075e59]/10 text-[#075e59] shadow-sm">

                  {imagePreview && !imageFailed ? (
                    <img
                      src={imagePreview}
                      alt="Student profile"
                      onError={() =>
                        setImageFailed(true)
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserRound size={34} />
                  )}

                </div>

                <div className="min-w-0 flex-1">

                  <h3 className="break-words text-base font-bold text-slate-800">
                    {form.first_name}{" "}
                    {form.last_name}
                  </h3>

                  <p className="mt-0.5 text-xs text-slate-500">
                    {form.registration_number || "—"}
                  </p>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                    disabled={saving}
                    className="hidden"
                  />

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      fileInputRef.current?.click()
                    }
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#075e59] hover:underline disabled:opacity-50"
                  >
                    <Upload size={14} />
                    Change Profile Image
                  </button>

                  <p className="mt-1 text-[10px] text-slate-400">
                    JPG, PNG or WEBP. Maximum 5 MB.
                  </p>

                  {imageFile && (
                    <p className="mt-1 break-all text-xs text-emerald-700">
                      {imageFile.name}
                    </p>
                  )}

                </div>
              </div>

              {/* PERSONAL INFORMATION */}

              <section>
                <SectionTitle icon={UserRound}>
                  Personal Information
                </SectionTitle>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

                  <FormField
                    {...commonFieldProps}
                    label="First Name"
                    name="first_name"
                    value={form.first_name}
                    maxLength={100}
                    required
                  />

                  <FormField
                    {...commonFieldProps}
                    label="Last Name"
                    name="last_name"
                    value={form.last_name}
                    maxLength={100}
                    required
                  />

                  <FormField
                    {...commonFieldProps}
                    label="Email Address"
                    name="email"
                    type="email"
                    value={form.email}
                    maxLength={150}
                    required
                  />

                  <FormField
                    {...commonFieldProps}
                    label="Phone Number"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    maxLength={10}
                    placeholder="10-digit phone number"
                  />

                  <FormField
                    {...commonFieldProps}
                    label="Date of Birth"
                    name="date_of_birth"
                    type="date"
                    value={form.date_of_birth}
                  />

                  <SelectField
                    {...commonFieldProps}
                    label="Gender"
                    name="gender"
                    value={form.gender}
                    placeholder="Select Gender"
                    options={[
                      {
                        value: "MALE",
                        label: "Male",
                      },
                      {
                        value: "FEMALE",
                        label: "Female",
                      },
                      {
                        value: "OTHER",
                        label: "Other",
                      },
                    ]}
                  />

                </div>

                <p className="mt-2 text-[11px] text-slate-500">
                  Changing the email address may also change the student's login email.
                </p>
              </section>

              {/* ACADEMIC INFORMATION */}

              <section>
                <SectionTitle icon={GraduationCap}>
                  Academic Information
                </SectionTitle>

                {masterLoading && (
                  <div className="mb-3 flex items-center gap-2 text-xs text-[#075e59]">
                    <Loader2
                      size={15}
                      className="animate-spin"
                    />

                    Loading academic options...
                  </div>
                )}

                {masterError && (
                  <div className="mb-3 rounded-lg border border-red-100 bg-red-50 p-3 text-xs text-red-700">
                    {masterError}. Personal information can still be updated.
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

                  <FormField
                    {...commonFieldProps}
                    label="Roll Number"
                    name="roll_number"
                    value={form.roll_number}
                    maxLength={50}
                    required
                  />

                  <FormField
                    {...commonFieldProps}
                    label="Registration Number"
                    name="registration_number"
                    value={form.registration_number}
                    maxLength={100}
                    required
                  />

                  <SelectField
                    label="Department"
                    name="department_id"
                    value={form.department_id}
                    onChange={handleChange}
                    options={toOptions(
                      departments,
                      "name"
                    )}
                    placeholder="Select Department"
                    disabled={academicDisabled}
                    required={academicChanged}
                  />

                  <SelectField
                    label="Degree Program"
                    name="program_id"
                    value={form.program_id}
                    onChange={handleChange}
                    options={toOptions(
                      programs,
                      "program_name"
                    )}
                    placeholder="Select Program"
                    disabled={
                      academicDisabled ||
                      !form.department_id
                    }
                    required={academicChanged}
                  />

                  <SelectField
                    label="Academic Session"
                    name="academic_session_id"
                    value={form.academic_session_id}
                    onChange={handleChange}
                    options={toOptions(
                      sessions,
                      "session_name"
                    )}
                    placeholder="Select Session"
                    disabled={
                      academicDisabled ||
                      !form.program_id
                    }
                    required={academicChanged}
                  />

                  <SelectField
                    label="Regulation"
                    name="regulation_id"
                    value={form.regulation_id}
                    onChange={handleChange}
                    options={regulations.map(
                      (item) => ({
                        value: str(item.id),
                        label:
                          item.regulation_code ||
                          item.regulation_name,
                      })
                    )}
                    placeholder="Select Regulation"
                    disabled={
                      academicDisabled ||
                      !form.academic_session_id
                    }
                    required={academicChanged}
                  />

                  <SelectField
                    label="Student Year"
                    name="current_year"
                    value={form.current_year}
                    onChange={handleChange}
                    options={years.map((year) => ({
                      value: str(year),
                      label: `Year ${year}`,
                    }))}
                    placeholder="Select Year"
                    disabled={
                      academicDisabled ||
                      !form.program_id
                    }
                    required={academicChanged}
                  />

                  <SelectField
                    label="Semester"
                    name="semester_id"
                    value={form.semester_id}
                    onChange={handleChange}
                    options={semesters.map(
                      (item) => ({
                        value: str(item.id),
                        label:
                          item.semester_name ||
                          `Semester ${item.semester_number}`,
                      })
                    )}
                    placeholder="Select Semester"
                    disabled={
                      academicDisabled ||
                      !form.current_year
                    }
                    required={academicChanged}
                  />

                  <SelectField
                    label="Section"
                    name="section_id"
                    value={form.section_id}
                    onChange={handleChange}
                    options={toOptions(
                      sections,
                      "section_name"
                    )}
                    placeholder="No Section"
                    disabled={
                      academicDisabled ||
                      !form.program_id
                    }
                  />

                  <FormField
                    {...commonFieldProps}
                    label="Admission Date"
                    name="admission_date"
                    type="date"
                    value={form.admission_date}
                    required={Boolean(
                      originalFormRef.current.admission_date
                    )}
                  />

                  <FormField
                    label="Enrollment Status"
                    name="enrollment_status"
                    value={
                      academic.enrollment_status ||
                      "Not Enrolled"
                    }
                    disabled
                  />

                  <FormField
                    label="Student Status"
                    name="student_status"
                    value={student.status || "—"}
                    disabled
                  />

                </div>

                <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#075e59]/10 bg-[#075e59]/[0.04] p-3 text-xs leading-relaxed text-[#075e59]">

                  <Info
                    size={16}
                    className="mt-0.5 shrink-0"
                  />

                  <span>
                    Academic corrections are allowed for eligible students. Students with existing examination records or previous academic history must use Enrollment &amp; Promotion for academic progression.
                  </span>

                </div>

                {academicChanged && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setForm((previous) => {
                        const next = {
                          ...previous,
                        };

                        academicKeys.forEach((key) => {
                          next[key] =
                            originalFormRef.current[key];
                        });

                        return next;
                      });

                      setError("");
                    }}
                    className="mt-2 text-xs font-semibold text-[#075e59] hover:underline"
                  >
                    Reset Academic Changes
                  </button>
                )}

              </section>

              {/* FAMILY INFORMATION */}

              <section>
                <SectionTitle icon={Users}>
                  Family Information
                </SectionTitle>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                  <FormField
                    {...commonFieldProps}
                    label="Father's Name"
                    name="father_name"
                    value={form.father_name}
                    maxLength={100}
                    placeholder="Enter father's name"
                  />

                  <FormField
                    {...commonFieldProps}
                    label="Mother's Name"
                    name="mother_name"
                    value={form.mother_name}
                    maxLength={100}
                    placeholder="Enter mother's name"
                  />

                  <FormField
                    {...commonFieldProps}
                    label="Guardian Phone"
                    name="guardian_phone"
                    type="tel"
                    value={form.guardian_phone}
                    maxLength={10}
                    placeholder="10-digit guardian phone"
                  />

                  <FormField
                    {...commonFieldProps}
                    label="Emergency Contact"
                    name="emergency_contact"
                    type="tel"
                    value={form.emergency_contact}
                    maxLength={10}
                    placeholder="10-digit emergency contact"
                  />

                </div>
              </section>

              {/* ADDRESS INFORMATION */}

              <section>
                <SectionTitle icon={MapPin}>
                  Address Details
                </SectionTitle>

                <label
                  htmlFor="edit-address"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Residential Address
                </label>

                <textarea
                  id="edit-address"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  disabled={saving}
                  rows={3}
                  maxLength={1000}
                  placeholder="Enter residential address"
                  className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#075e59] focus:ring-2 focus:ring-[#075e59]/10 disabled:bg-slate-100"
                />

              </section>

            </div>

            {/* FIXED FOOTER */}

            <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-3">

              {error && (
                <div
                  role="alert"
                  className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2">

                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    (academicChanged && academicDisabled)
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#075e59] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#054a46] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2
                        size={16}
                        className="animate-spin"
                      />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      Save Changes
                    </>
                  )}
                </button>

              </div>
            </div>

          </form>
        </div>
      </div>

      {/* PROFESSIONAL CUSTOM CONFIRMATION MODAL */}
      {showConfirm && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <AlertCircle size={20} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Confirm Academic Changes</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Save the academic configuration changes? Existing examination records will be protected by server validation.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeSave}
                className="rounded-lg bg-[#075e59] px-4 py-2 text-sm font-semibold text-white hover:bg-[#054a46] transition-colors"
              >
                Confirm &amp; Save
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}