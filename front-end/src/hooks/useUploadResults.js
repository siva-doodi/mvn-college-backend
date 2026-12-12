
"use client";

import { useCallback, useEffect, useState } from "react";
import resultService from "@/services/uploadResultsService";

export default function useResultUpload() {
    const [programs, setPrograms] = useState([]);

    // Separate semesters for each section
    const [uploadSemesters, setUploadSemesters] = useState([]);
    const [resultSemesters, setResultSemesters] = useState([]);

    const [academicSessions, setAcademicSessions] = useState([]);
    const [batches, setBatches] = useState([]);
    const [semesterResults, setSemesterResults] = useState([]);

    const [preview, setPreview] = useState(null);
    const [confirmation, setConfirmation] = useState(null);

    const [loading, setLoading] = useState({
        programs: false,
        semesters: false,
        academicSessions: false,
        template: false,
        preview: false,
        confirm: false,
        batches: false,
        results: false,
        publish: false,
    });

    const [error, setError] = useState("");

    const updateLoading = (key, value) => {
        setLoading((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    const getErrorMessage = (err) =>
        err?.response?.data?.message ||
        err?.message ||
        "Something went wrong. Please try again.";

    // GET PROGRAMS
    const fetchPrograms = useCallback(async () => {
        updateLoading("programs", true);
        setError("");

        try {
            const response = await resultService.getPrograms();
            setPrograms(response?.data || []);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            updateLoading("programs", false);
        }
    }, []);

    // GET ACADEMIC SESSIONS
    const fetchAcademicSessions = useCallback(async () => {
        updateLoading("academicSessions", true);

        try {
            const response = await resultService.getAcademicSessions();
            setAcademicSessions(response?.data || []);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            updateLoading("academicSessions", false);
        }
    }, []);

    // CURRENT ACADEMIC SESSION
    const currentAcademicSession =
        academicSessions.find(
            (session) => Number(session.is_current) === 1
        ) || null;

    // GET UPLOAD RESULTS SEMESTERS
    const fetchUploadSemesters = useCallback(async (programId) => {
        if (!programId) {
            setUploadSemesters([]);
            return;
        }

        updateLoading("uploadSemesters", true);
        setError("");

        try {
            const response = await resultService.getSemesters(programId);
            setUploadSemesters(response?.data || []);
        } catch (err) {
            setError(getErrorMessage(err));
            setUploadSemesters([]);
        } finally {
            updateLoading("uploadSemesters", false);
        }
    }, []);

    // GET VIEW SEMESTER RESULTS SEMESTERS
    const fetchResultSemesters = useCallback(async (programId) => {
        if (!programId) {
            setResultSemesters([]);
            return;
        }

        updateLoading("semesters", true);
        setError("");

        try {
            const response = await resultService.getSemesters(programId);
            setResultSemesters(response?.data || []);
        } catch (err) {
            setError(getErrorMessage(err));
            setResultSemesters([]);
        } finally {
            updateLoading("semesters", false);
        }
    }, []);

    // DOWNLOAD TEMPLATE
    const downloadTemplate = async (params) => {
        updateLoading("template", true);
        setError("");

        try {
            const blob = await resultService.downloadTemplate(params);

            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = "semester-result-template.xlsx";

            document.body.appendChild(link);
            link.click();
            link.remove();

            window.URL.revokeObjectURL(url);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            updateLoading("template", false);
        }
    };

    // PREVIEW EXCEL UPLOAD
    const previewUpload = async ({
        file,
        programId,
        semesterId,
        academicSessionId,
        examinationName,
        examinationDate,
    }) => {
        updateLoading("preview", true);
        setError("");
        setPreview(null);

        try {
            const formData = new FormData();

            formData.append("file", file);
            formData.append("program_id", programId);
            formData.append("semester_id", semesterId);
            formData.append("academic_session_id", academicSessionId);
            formData.append("examination_name", examinationName);

            if (examinationDate) {
                formData.append("examination_date", examinationDate);
            }

            const response = await resultService.previewUpload(formData);

            setPreview(response?.data || null);

            return response?.data;
        } catch (err) {
            setError(getErrorMessage(err));
            throw err;
        } finally {
            updateLoading("preview", false);
        }
    };

    // CONFIRM UPLOAD
    const confirmUpload = async () => {
        if (!preview?.upload_token) {
            setError(
                "Upload token is missing. Please preview the Excel file again."
            );
            return;
        }

        updateLoading("confirm", true);
        setError("");

        try {
            const response = await resultService.confirmUpload(
                preview.upload_token
            );

            setConfirmation(response?.data || null);
            setPreview(null);

            await fetchBatches();

            return response?.data;
        } catch (err) {
            setError(getErrorMessage(err));
            throw err;
        } finally {
            updateLoading("confirm", false);
        }
    };

    // GET UPLOAD BATCHES
    const fetchBatches = useCallback(async (params = {}) => {
        updateLoading("batches", true);

        try {
            const response = await resultService.getBatches(params);

            setBatches(response?.batches || []);

            return response;
        } catch (err) {
            setError(getErrorMessage(err));
            return null;
        } finally {
            updateLoading("batches", false);
        }
    }, []);

    // GET SEMESTER RESULTS
    const fetchSemesterResults = async (params) => {
        updateLoading("results", true);
        setError("");

        try {
            const response = await resultService.getSemesterResults(params);

            setSemesterResults(response?.results || []);

            return response;
        } catch (err) {
            setError(getErrorMessage(err));
            return null;
        } finally {
            updateLoading("results", false);
        }
    };

    // PUBLISH RESULT BATCH
    const publishBatch = async (batchId) => {
        updateLoading("publish", true);
        setError("");

        try {
            const response = await resultService.publishBatch(batchId);

            await fetchBatches();

            return response;
        } catch (err) {
            setError(getErrorMessage(err));
            throw err;
        } finally {
            updateLoading("publish", false);
        }
    };

    // CLEAR PREVIEW
    const clearPreview = () => {
        setPreview(null);
        setConfirmation(null);
        setError("");
    };

    // INITIAL DATA
    useEffect(() => {
        fetchPrograms();
        fetchAcademicSessions();
        fetchBatches();
    }, [
        fetchPrograms,
        fetchAcademicSessions,
        fetchBatches,
    ]);

    return {
        programs,

        // Separate semester states
        uploadSemesters,
        resultSemesters,

        academicSessions,
        currentAcademicSession,
        batches,
        semesterResults,
        preview,
        confirmation,
        loading,
        error,

        // Separate semester fetch functions
        fetchUploadSemesters,
        fetchResultSemesters,

        fetchAcademicSessions,
        downloadTemplate,
        previewUpload,
        confirmUpload,
        fetchBatches,
        fetchSemesterResults,
        publishBatch,
        clearPreview,
    };
}
