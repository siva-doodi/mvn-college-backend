
import api from "@/lib/axios";

const BASE_URL = "/master-data";

// ========================================
// DEPARTMENTS
// ========================================

export const getDepartments = (params = {}) =>
    api.get(`${BASE_URL}/departments`, { params })
        .then((res) => res.data);

export const createDepartment = (payload) =>
    api.post(`${BASE_URL}/departments`, payload)
        .then((res) => res.data);

export const updateDepartment = (id, payload) =>
    api.put(`${BASE_URL}/departments/${id}`, payload)
        .then((res) => res.data);

export const updateDepartmentStatus = (id, is_active) =>
    api.patch(
        `${BASE_URL}/departments/${id}/status`,
        { is_active }
    ).then((res) => res.data);

// ========================================
// DEGREE PROGRAMS
// ========================================

export const getPrograms = (params = {}) =>
    api.get(`${BASE_URL}/programs`, { params })
        .then((res) => res.data);

export const createProgram = (payload) =>
    api.post(`${BASE_URL}/programs`, payload)
        .then((res) => res.data);

export const updateProgram = (id, payload) =>
    api.put(`${BASE_URL}/programs/${id}`, payload)
        .then((res) => res.data);

export const updateProgramStatus = (id, is_active) =>
    api.patch(
        `${BASE_URL}/programs/${id}/status`,
        { is_active }
    ).then((res) => res.data);

// ========================================
// ACADEMIC SESSIONS
// ========================================

export const getAcademicSessions = () =>
    api.get(`${BASE_URL}/academic-sessions`)
        .then((res) => res.data);

export const createAcademicSession = (payload) =>
    api.post(`${BASE_URL}/academic-sessions`, payload)
        .then((res) => res.data);

export const updateAcademicSession = (id, payload) =>
    api.put(
        `${BASE_URL}/academic-sessions/${id}`,
        payload
    ).then((res) => res.data);

// ========================================
// SEMESTERS
// ========================================

export const getSemesters = (params = {}) =>
    api.get(`${BASE_URL}/semesters`, { params })
        .then((res) => res.data);

export const createSemester = (payload) =>
    api.post(`${BASE_URL}/semesters`, payload)
        .then((res) => res.data);

export const updateSemester = (id, payload) =>
    api.put(`${BASE_URL}/semesters/${id}`, payload)
        .then((res) => res.data);

// ========================================
// SUBJECTS
// ========================================

export const getSubjects = (params = {}) =>
    api.get(`${BASE_URL}/subjects`, { params })
        .then((res) => res.data);

export const createSubject = (payload) =>
    api.post(`${BASE_URL}/subjects`, payload)
        .then((res) => res.data);

export const updateSubject = (id, payload) =>
    api.put(`${BASE_URL}/subjects/${id}`, payload)
        .then((res) => res.data);

// ========================================
// DYNAMIC SUBJECT TYPES
// ========================================

// Fetch all active Subject Types.
export const getSubjectTypes = () =>
    api.get(`${BASE_URL}/subject-types`)
        .then((res) => res.data);

// Create a new Subject Type.
export const createSubjectType = (payload) =>
    api.post(`${BASE_URL}/subject-types`, payload)
        .then((res) => res.data);
