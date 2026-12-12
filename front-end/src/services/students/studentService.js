
const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const STUDENTS_API = `${API_BASE}/api/students`;

const ACADEMICS_API =
  `${API_BASE}/api/academics/admin`;

// ============================================
// GET ADMIN TOKEN
// ============================================

function getAdminToken() {
  if (typeof window === "undefined") {
    throw new Error(
      "Student management requires browser authentication."
    );
  }

  const token = localStorage.getItem("admin_token");

  if (!token) {
    throw new Error(
      "Admin session not found. Please log in again."
    );
  }

  return token;
}

// ============================================
// HANDLE API RESPONSE
// ============================================

async function handleResponse(response) {
  const result = await response
    .json()
    .catch(() => ({}));

  if (response.status === 401) {
    throw new Error(
      result.message ||
      "Your admin session has expired. Please log in again."
    );
  }

  if (response.status === 403) {
    throw new Error(
      result.message ||
      "Administrator access denied."
    );
  }

  if (!response.ok || result.success !== true) {
    throw new Error(
      result.message ||
      `Request failed (${response.status}).`
    );
  }

  return result;
}

// ============================================
// PROFILE IMAGE URL
// ============================================

export function getStudentImageUrl(image) {
  if (!image || typeof image !== "string") {
    return "";
  }

  const value = image.trim();

  if (!value) return "";

  if (/^(https?:\/\/|blob:|data:image\/)/i.test(value)) {
    return value;
  }

  return `${API_BASE}/${value.replace(/^\/+/, "")}`;
}

// ============================================
// GET STUDENTS
// ============================================

export const getStudents = async (
  params = {},
  options = {}
) => {
  const token = getAdminToken();

  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
    ) {
      queryParams.set(
        key,
        String(value).trim()
      );
    }
  });

  const queryString = queryParams.toString();

  const url = queryString
    ? `${STUDENTS_API}?${queryString}`
    : STUDENTS_API;

  const response = await fetch(url, {
    method: "GET",

    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },

    cache: "no-store",
    signal: options.signal,
  });

  return handleResponse(response);
};

// ============================================
// GET ACADEMIC MASTER DATA
// ============================================

export const getStudentAcademicMasterData =
  async (options = {}) => {
    const token = getAdminToken();

    const response = await fetch(
      `${ACADEMICS_API}/master-data`,
      {
        method: "GET",

        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },

        cache: "no-store",
        signal: options.signal,
      }
    );

    const result = await handleResponse(response);

    const data = result.data || {};

    return {
      departments: data.departments || [],
      programs: data.programs || [],
      sessions: data.sessions || [],
      regulations: data.regulations || [],
      sections: data.sections || [],
      semesters: data.semesters || [],
      programRegulations:
        data.programRegulations || [],
    };
  };

// ============================================
// UPDATE STUDENT + PROFILE IMAGE
// ============================================

export const updateStudent = async (
  studentId,
  formData
) => {
  const id = Number(studentId);

  if (
    !Number.isSafeInteger(id) ||
    id <= 0
  ) {
    throw new Error("Invalid student ID.");
  }

  if (
    typeof FormData === "undefined" ||
    !(formData instanceof FormData)
  ) {
    throw new Error(
      "Invalid student update data."
    );
  }

  const token = getAdminToken();

  const response = await fetch(
    `${STUDENTS_API}/${id}`,
    {
      method: "PUT",

      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },

      body: formData,
    }
  );

  return handleResponse(response);
};
