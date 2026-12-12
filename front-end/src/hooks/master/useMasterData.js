
"use client";

import { useCallback, useEffect, useState } from "react";

import {
  getDepartments,
  createDepartment,
  updateDepartment,
  updateDepartmentStatus,

  getPrograms,
  createProgram,
  updateProgram,
  updateProgramStatus,

  getAcademicSessions,
  createAcademicSession,
  updateAcademicSession,

  getSemesters,
  createSemester,
  updateSemester,

  getSubjects,
  createSubject,
  updateSubject,
} from "@/services/master/masterService";

const INITIAL_DATA = {
  departments: [],
  programs: [],
  academicSessions: [],
  semesters: [],
  subjects: [],
};

const getArray = (response) => {
  return Array.isArray(response?.data) ? response.data : [];
};

export default function useMasterData() {
  const [masterData, setMasterData] = useState(INITIAL_DATA);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  // ========================================
  // FETCH ALL MASTER DATA
  // ========================================

  const fetchMasterData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.allSettled([
        getDepartments({ status: "all" }),
        getPrograms({ status: "all" }),
        getAcademicSessions(),
        getSemesters({ status: "all" }),
        getSubjects({ status: "all" }),
      ]);

      const keys = [
        "departments",
        "programs",
        "academicSessions",
        "semesters",
        "subjects",
      ];

      const nextData = { ...INITIAL_DATA };
      const failed = [];

      results.forEach((result, index) => {
        if (result.status === "fulfilled") {
          nextData[keys[index]] = getArray(result.value);
        } else {
          failed.push(keys[index]);
          console.error(
            `Failed to fetch ${keys[index]}:`,
            result.reason
          );
        }
      });

      setMasterData(nextData);

      if (failed.length > 0) {
        setError(`Could not load: ${failed.join(", ")}`);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load master data"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMasterData();
  }, [fetchMasterData]);

  // ========================================
  // CREATE / UPDATE RECORD
  // ========================================

  const saveRecord = async (tab, id, payload) => {
    const actions = {
      departments: {
        create: createDepartment,
        update: updateDepartment,
      },
      programs: {
        create: createProgram,
        update: updateProgram,
      },
      sessions: {
        create: createAcademicSession,
        update: updateAcademicSession,
      },
      semesters: {
        create: createSemester,
        update: updateSemester,
      },
      subjects: {
        create: createSubject,
        update: updateSubject,
      },
    };

    const action = actions[tab];

    if (!action) {
      throw new Error("Invalid master data section");
    }

    try {
      setSaving(true);
      setActionError("");

      const response = id
        ? await action.update(id, payload)
        : await action.create(payload);

      if (response?.success === false) {
        throw new Error(response.message || "Operation failed");
      }

      await fetchMasterData();
      return response;
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to save record";

      setActionError(message);
      throw err;
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // ACTIVATE / DEACTIVATE
  // ========================================

  const changeStatus = async (tab, id, is_active) => {
    try {
      setSaving(true);
      setActionError("");

      let response;

      if (tab === "departments") {
        response = await updateDepartmentStatus(id, is_active);
      } else if (tab === "programs") {
        response = await updateProgramStatus(id, is_active);
      } else if (tab === "sessions") {
        response = await updateAcademicSession(id, { is_active });
      } else if (tab === "semesters") {
        response = await updateSemester(id, { is_active });
      } else if (tab === "subjects") {
        response = await updateSubject(id, { is_active });
      } else {
        throw new Error("Invalid master data section");
      }

      if (response?.success === false) {
        throw new Error(response.message || "Status update failed");
      }

      await fetchMasterData();
      return response;
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to update status";

      setActionError(message);
      throw err;
    } finally {
      setSaving(false);
    }
  };

  return {
    masterData,
    loading,
    saving,
    error,
    actionError,
    refresh: fetchMasterData,
    saveRecord,
    changeStatus,
  };
}
