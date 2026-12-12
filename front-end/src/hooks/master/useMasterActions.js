
"use client";

import { useState } from "react";

import {
  createDepartment,
  updateDepartment,
  updateDepartmentStatus,
  createProgram,
  updateProgram,
  updateProgramStatus,
  createAcademicSession,
  updateAcademicSession,
  createSemester,
  updateSemester,
  createSubject,
  updateSubject,
} from "@/services/master.service";

export default function useMasterActions() {
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");

  const execute = async (serviceFunction, ...args) => {
    try {
      setActionLoading(true);
      setActionError("");

      const response = await serviceFunction(...args);

      if (response.success === false) {
        throw new Error(
          response.message || "Operation failed"
        );
      }

      return response;
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Something went wrong";

      setActionError(message);
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  return {
    actionLoading,
    actionError,

    // Departments
    createDepartment: (payload) =>
      execute(createDepartment, payload),

    updateDepartment: (id, payload) =>
      execute(updateDepartment, id, payload),

    updateDepartmentStatus: (id, is_active) =>
      execute(updateDepartmentStatus, id, is_active),

    // Programs
    createProgram: (payload) =>
      execute(createProgram, payload),

    updateProgram: (id, payload) =>
      execute(updateProgram, id, payload),

    updateProgramStatus: (id, is_active) =>
      execute(updateProgramStatus, id, is_active),

    // Academic Sessions
    createAcademicSession: (payload) =>
      execute(createAcademicSession, payload),

    updateAcademicSession: (id, payload) =>
      execute(updateAcademicSession, id, payload),

    // Semesters
    createSemester: (payload) =>
      execute(createSemester, payload),

    updateSemester: (id, payload) =>
      execute(updateSemester, id, payload),

    // Subjects
    createSubject: (payload) =>
      execute(createSubject, payload),

    updateSubject: (id, payload) =>
      execute(updateSubject, id, payload),
  };
}
