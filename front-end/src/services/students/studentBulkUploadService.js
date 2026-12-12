import axios from "axios";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const STUDENTS_API = `${API_BASE}/api/students`;

// --------------------------------------------------
// ADMIN TOKEN
// --------------------------------------------------

function getAdminToken() {
  if (typeof window === "undefined") return "";

  // Admin-only routes must NEVER use the student token.
  return localStorage.getItem("admin_token") || "";
}

function getAuthHeaders() {
  const token = getAdminToken();

  if (!token) {
    const error = new Error(
      "Admin session not found. Please log in as administrator."
    );
    error.response = {
      status: 401,
      data: { message: error.message },
    };
    throw error;
  }

  return { Authorization: `Bearer ${token}` };
}

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

// When using responseType: "blob", a server error comes back
// as a Blob containing JSON. Convert it back so
// err.response.data.message keeps working in the hook.
async function normalizeBlobError(err) {
  if (err?.response?.data instanceof Blob) {
    try {
      const text = await err.response.data.text();
      err.response.data = JSON.parse(text);
    } catch {
      // Keep the original Blob if it's not JSON
    }
  }

  return err;
}

// --------------------------------------------------
// DOWNLOAD TEMPLATE
// --------------------------------------------------

export async function downloadStudentTemplate() {
  const headers = getAuthHeaders();

  let response;

  try {
    response = await axios.get(
      `${STUDENTS_API}/download-template`,
      {
        headers,
        responseType: "blob",
      }
    );
  } catch (err) {
    throw await normalizeBlobError(err);
  }

  // Trigger browser download
  const url = window.URL.createObjectURL(response.data);
  const link = document.createElement("a");

  link.href = url;
  link.download = "student_registration_template.xlsx";

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);

  return response.data;
}

// --------------------------------------------------
// UPLOAD STUDENTS EXCEL
// --------------------------------------------------

export async function uploadStudentsExcel(file, onProgress) {
  if (!file) {
    throw new Error("Please select an Excel file first.");
  }

  const headers = getAuthHeaders();

  // Do NOT add Content-Type here — the browser must set
  // multipart/form-data with the correct boundary.
  const formData = new FormData();
  formData.append("file", file);

  let response;

  try {
    response = await axios.post(
      `${STUDENTS_API}/upload`,
      formData,
      {
        headers,
        onUploadProgress: (event) => {
          if (!onProgress || !event.total) return;

          const percent = Math.round(
            (event.loaded * 100) / event.total
          );

          onProgress(percent);
        },
      }
    );
  } catch (err) {
    throw await normalizeBlobError(err);
  }

  // Returns { success, message, data } so the hook's
  // `response?.data` check keeps working.
  return response.data;
}

export default {
  downloadStudentTemplate,
  uploadStudentsExcel,
};