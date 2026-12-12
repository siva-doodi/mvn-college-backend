
"use client";

import { useCallback, useState } from "react";

import {
    downloadStudentTemplate,
    uploadStudentsExcel,
} from "@/services/students/studentBulkUploadService";

export default function useStudentBulkUpload() {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [downloading, setDownloading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");

    // --------------------------------------------------
    // FILE VALIDATION
    // --------------------------------------------------

    const validateFile = useCallback((selectedFile) => {
        if (!selectedFile) {
            return "Please select an Excel file.";
        }

        const allowedExtensions = ["xlsx", "xls"];

        const extension = selectedFile.name
            .split(".")
            .pop()
            .toLowerCase();

        if (!allowedExtensions.includes(extension)) {
            return "Only .xlsx and .xls files are allowed.";
        }

        if (selectedFile.size > 5 * 1024 * 1024) {
            return "File size must be less than 5 MB.";
        }

        return "";
    }, []);

    // --------------------------------------------------
    // SELECT FILE
    // --------------------------------------------------

    const selectFile = useCallback((selectedFile) => {
        setError("");
        setResult(null);
        setProgress(0);

        const validationError = validateFile(selectedFile);

        if (validationError) {
            setFile(null);
            setError(validationError);
            return;
        }

        setFile(selectedFile);
    }, [validateFile]);

    // --------------------------------------------------
    // REMOVE FILE
    // --------------------------------------------------

    const removeFile = useCallback(() => {
        setFile(null);
        setResult(null);
        setError("");
        setProgress(0);
    }, []);

    // --------------------------------------------------
    // DOWNLOAD TEMPLATE
    // --------------------------------------------------

    const downloadTemplate = useCallback(async () => {
        try {
            setDownloading(true);
            setError("");

            await downloadStudentTemplate();

        } catch (err) {
            const message =
                err.response?.data?.message ||
                "Unable to download Excel template.";

            setError(message);
        } finally {
            setDownloading(false);
        }
    }, []);

    // --------------------------------------------------
    // UPLOAD STUDENTS
    // --------------------------------------------------

    const uploadFile = useCallback(async () => {
        if (!file) {
            setError("Please select an Excel file first.");
            return;
        }

        try {
            setUploading(true);
            setError("");
            setResult(null);
            setProgress(0);

            const response = await uploadStudentsExcel(
                file,
                setProgress
            );

            // Backend response:
            // {
            //   success: true/false,
            //   message: "...",
            //   data: {
            //      total_records,
            //      successful_records,
            //      failed_records,
            //      successful: [],
            //      failed: []
            //   }
            // }

            if (!response?.data) {
                throw new Error(
                    response?.message || "Invalid server response."
                );
            }

            setResult(response);
            setProgress(100);

        } catch (err) {
            let message =
                err.response?.data?.message ||
                err.message ||
                "Student upload failed. Please try again.";

            // Handle non-JSON errors from the server
            if (
                err.response?.data instanceof Blob
            ) {
                try {
                    const errorData = JSON.parse(
                        await err.response.data.text()
                    );

                    message =
                        errorData.message || message;
                } catch {
                    // Keep original error message
                }
            }

            setError(message);

        } finally {
            setUploading(false);
        }
    }, [file]);

    // --------------------------------------------------
    // RESET UPLOAD
    // --------------------------------------------------

    const resetUpload = useCallback(() => {
        setFile(null);
        setResult(null);
        setError("");
        setProgress(0);
    }, []);

    return {
        file,
        uploading,
        downloading,
        progress,
        result,
        error,

        selectFile,
        removeFile,
        downloadTemplate,
        uploadFile,
        resetUpload,
    };
}
