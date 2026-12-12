
"use client";

import { useCallback, useEffect, useState } from "react";

import {
    getOrganizationDetails,
    updateOrganizationDetails,
} from "@/services/website/organizationDetailsService";

const createEmptyMember = () => ({
    localId: `${Date.now()}-${Math.random()}`,
    id: null,
    title: "",
    designation: "",
    desc1: "",
    desc2: "",
    desc3: "",
    img1: null,
});

const mapMemberData = (item) => ({
    localId: `${item.id}-${Math.random()}`,
    id: item.id || null,
    title: item.title || "",
    designation: item.designation || "",
    desc1: item.desc1 || "",
    desc2: item.desc2 || "",
    desc3: item.desc3 || "",
    img1: item.img1 || null,
});

export default function useOrganizationDetails(slug) {
    const [rows, setRows] = useState([createEmptyMember()]);
    const [organization, setOrganization] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [errors, setErrors] = useState([]);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchRecord = useCallback(async () => {
        if (!slug) return;

        try {
            setLoading(true);
            setError("");

            const response = await getOrganizationDetails(slug);

            if (!response?.success) {
                throw new Error(
                    response?.message || "Failed to fetch organization details"
                );
            }

            setOrganization(response.data?.organization || null);

            // Supports both a rows array and the existing details object.
            const existingRows =
                response.data?.rows ||
                (response.data?.details ? [response.data.details] : []);

            if (existingRows.length) {
                setRows(existingRows.map(mapMemberData));
            } else {
                setRows([createEmptyMember()]);
            }

            setErrors([]);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Something went wrong"
            );
        } finally {
            setLoading(false);
        }
    }, [slug]);

    useEffect(() => {
        fetchRecord();
    }, [fetchRecord]);

    const updateField = (index, field, value) => {
        setRows((prev) =>
            prev.map((row, rowIndex) =>
                rowIndex === index
                    ? { ...row, [field]: value }
                    : row
            )
        );

        setErrors((prev) =>
            prev.map((row, rowIndex) =>
                rowIndex === index
                    ? { ...row, [field]: "" }
                    : row
            )
        );

        setError("");
        setSuccess("");
    };

    const addMember = () => {
        setRows((prev) => [...prev, createEmptyMember()]);
        setErrors((prev) => [...prev, {}]);
        setSuccess("");
        setError("");
    };

    const removeMember = (index) => {
        setRows((prev) => prev.filter((_, i) => i !== index));
        setErrors((prev) => prev.filter((_, i) => i !== index));
        setSuccess("");
        setError("");
    };

    const validateRows = () => {
        return rows.map((row) => {
            const rowErrors = {};

            if (!row.title?.trim()) {
                rowErrors.title = "Title is required";
            }

            if (!row.desc1?.trim()) {
                rowErrors.desc1 = "Description 1 is required";
            }

            if (!row.desc2?.trim()) {
                rowErrors.desc2 = "Description 2 is required";
            }

            if (!row.desc3?.trim()) {
                rowErrors.desc3 = "Description 3 is required";
            }

            return rowErrors;
        });
    };

    const saveRecord = async () => {
        setError("");
        setSuccess("");

        const validationErrors = validateRows();
        setErrors(validationErrors);

        const hasErrors = validationErrors.some(
            (item) => Object.keys(item).length > 0
        );

        if (hasErrors) {
            setError("Please fill in all required fields for every member.");
            return false;
        }

        // New image uploads need multipart backend support.
        const hasNewImage = rows.some(
            (row) =>
                typeof File !== "undefined" &&
                row.img1 instanceof File
        );

        if (hasNewImage) {
            setError(
                "New image uploads are not enabled in the current backend API yet."
            );
            return false;
        }

        try {
            setSaving(true);

            const payload = {
                rows: rows.map((row) => ({
                    title: row.title.trim(),
                    designation: row.designation?.trim() || "",
                    desc1: row.desc1.trim(),
                    desc2: row.desc2.trim(),
                    desc3: row.desc3.trim(),
                    img1: typeof row.img1 === "string" ? row.img1 : null,
                })),
            };

            const response = await updateOrganizationDetails(
                slug,
                payload
            );

            if (!response?.success) {
                throw new Error(
                    response?.message || "Failed to save organization members"
                );
            }

            setSuccess("Organization members saved successfully.");

            const savedRows = response.data?.rows || [];

            if (savedRows.length) {
                setRows(savedRows.map(mapMemberData));
            }

            setErrors([]);
            return true;
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Failed to save organization members"
            );

            return false;
        } finally {
            setSaving(false);
        }
    };

    return {
        rows,
        organization,
        loading,
        saving,
        errors,
        error,
        success,
        updateField,
        addMember,
        removeMember,
        saveRecord,
        fetchRecord,
    };
}
