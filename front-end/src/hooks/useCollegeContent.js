import { useCallback, useEffect, useState } from "react";

import {
    getCollegeContent,
    updateCollegeContent,
} from "@/services/collegeContentService";

const IMAGE_FIELDS = {
    principal: "image",
    leadership: "profile_image",
    "about-college": "image",
};

export default function useCollegeContent(section) {
    const [records, setRecords] = useState([]);
    const [selectedRecord, setSelectedRecord] = useState(null);

    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const imageField = IMAGE_FIELDS[section];

    const fetchRecords = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getCollegeContent(section);

            if (response.success) {
                setRecords(response.data || []);
            } else {
                setRecords([]);
                setError(response.message || "Failed to fetch records");
            }
        } catch (err) {
            console.error("Fetch College Content:", err);

            setRecords([]);
            setError(
                err.response?.data?.message ||
                "Unable to load college content"
            );
        } finally {
            setLoading(false);
        }
    }, [section]);

    useEffect(() => {
        setSelectedRecord(null);
        setImageFile(null);
        setImagePreview("");
        setSuccess("");

        fetchRecords();
    }, [fetchRecords]);

    // Revoke temporary preview URLs when they are replaced or component unmounts.
    useEffect(() => {
        return () => {
            if (imagePreview?.startsWith("blob:")) {
                URL.revokeObjectURL(imagePreview);
            }
        };
    }, [imagePreview]);

    const startEdit = (record) => {
        setSelectedRecord({ ...record });
        setImageFile(null);
        setImagePreview(record[imageField] || "");
        setError("");
        setSuccess("");
    };

    const cancelEdit = () => {
        setSelectedRecord(null);
        setImageFile(null);
        setImagePreview("");
        setError("");
        setSuccess("");
    };

    const handleChange = (field, value) => {
        setSelectedRecord((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const handleImageChange = (event, fieldName) => {
        const file = event.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Please select a JPG, PNG or WEBP image.");
            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Image size must be less than 5 MB.");
            event.target.value = "";
            return;
        }

        setError("");
        setImageFile(file);

        const previewUrl = URL.createObjectURL(file);
        setImagePreview(previewUrl);

        // Keep the selected field name aligned with the active section.
        if (fieldName !== imageField) {
            setError("Invalid image field for this section.");
            setImageFile(null);
            return;
        }
    };

    const saveRecord = async () => {
        if (!selectedRecord?.id) {
            setError("Please select a record to edit");
            return false;
        }

        if (!String(selectedRecord.title || "").trim()) {
            setError("Title is required");
            return false;
        }

        if (
            section === "leadership" &&
            !String(selectedRecord.person_name || "").trim()
        ) {
            setError("Person name is required");
            return false;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const {
                id,
                created_at,
                updated_at,
                ...recordFields
            } = selectedRecord;

            const formData = new FormData();

            Object.entries(recordFields).forEach(([key, value]) => {
                formData.append(key, value ?? "");
            });

            // Add the actual image file only when the user selects a new one.
            if (imageFile) {
                formData.append(imageField, imageFile);
            }

            const response = await updateCollegeContent(
                section,
                id,
                formData
            );

            if (response.success) {
                setSuccess("Content updated successfully");

                // Reload records so the newly saved image path is displayed.
                const updatedRecord = response.data;

                await fetchRecords();

                if (updatedRecord) {
                    setSelectedRecord(updatedRecord);
                    setImagePreview(updatedRecord[imageField] || "");
                } else {
                    const refreshed = await getCollegeContent(section);
                    const record = (refreshed.data || []).find(
                        (item) => item.id === id
                    );

                    setSelectedRecord(record || null);
                    setImagePreview(record?.[imageField] || "");
                }

                setImageFile(null);
                return true;
            }

            setError(response.message || "Failed to update content");
            return false;
        } catch (err) {
            console.error("Update College Content:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update content"
            );

            return false;
        } finally {
            setSaving(false);
        }
    };

    return {
        records,
        selectedRecord,
        imageFile,
        imagePreview,
        loading,
        saving,
        error,
        success,
        startEdit,
        cancelEdit,
        handleChange,
        handleImageChange,
        saveRecord,
        refreshRecords: fetchRecords,
    };
}