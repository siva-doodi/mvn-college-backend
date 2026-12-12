
"use client";

import { useCallback, useEffect, useState } from "react";

import {
    getWebsitePages,
    createWebsitePage,
    updateWebsitePage,
    deleteWebsitePage,
    getWebsiteImageUrl,
} from "@/services/websitePageService";

export const websiteTabs = [
    { id: "whychoose", label: "Why Choose" },
    { id: "courses", label: "Courses" },
    { id: "organization", label: "Organization" },
    { id: "facilities", label: "Facilities" },
    { id: "life-at-mvn", label: "Life at MVN" },
    { id: "news-events", label: "News & Events" },
    { id: "achievements", label: "Achievements" },
    { id: "alumni", label: "Alumni" },
];

const emptyForm = {
    title: "",
    slug: "",
    text: "",
    desc1: "",
    desc2: "",
    desc3: "",
};

export default function useWebsitePages() {
    const [activeTab, setActiveTab] = useState("whychoose");
    const [records, setRecords] = useState([]);

    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);

    // Actual selected image file
    const [imageFile, setImageFile] = useState(null);

    // Image preview URL
    const [imagePreview, setImagePreview] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [deleteId, setDeleteId] = useState(null);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Fetch records
    const fetchRecords = useCallback(async (signal) => {
        try {
            setLoading(true);
            setError("");

            const response = await getWebsitePages(
                activeTab,
                signal
            );

            setRecords(response.data || []);
        } catch (err) {
            if (
                err.name !== "CanceledError" &&
                err.code !== "ERR_CANCELED"
            ) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load website records."
                );
            }
        } finally {
            setLoading(false);
        }
    }, [activeTab]);

    // Load records when tab changes
    useEffect(() => {
        const controller = new AbortController();

        setRecords([]);
        setModalOpen(false);
        setEditingId(null);
        setForm({ ...emptyForm });
        setImageFile(null);
        setImagePreview("");
        setMessage("");
        setError("");

        fetchRecords(controller.signal);

        return () => {
            controller.abort();
        };
    }, [activeTab, fetchRecords]);

    // Clean up preview URLs
    useEffect(() => {
        return () => {
            if (imagePreview.startsWith("blob:")) {
                URL.revokeObjectURL(imagePreview);
            }
        };
    }, [imagePreview]);

    // Change active tab
    const changeTab = (tab) => {
        setActiveTab(tab);
    };

    // Open add modal
    const openAddModal = () => {
        setEditingId(null);
        setForm({ ...emptyForm });
        setImageFile(null);
        setImagePreview("");
        setError("");
        setMessage("");
        setModalOpen(true);
    };

    // Open edit modal
    const openEditModal = (record) => {
        setEditingId(record.id);

        setForm({
            title: record.title || "",
            slug: record.slug || "",
            text: record.text || "",
            desc1: record.desc1 || "",
            desc2: record.desc2 || "",
            desc3: record.desc3 || "",
        });

        // Do not upload the existing image again.
        // Only upload when the user selects a new file.
        setImageFile(null);
        setImagePreview(getWebsiteImageUrl(record.img1));

        setError("");
        setMessage("");
        setModalOpen(true);
    };

    // Close modal
    const closeModal = () => {
        if (saving) return;

        setModalOpen(false);
        setEditingId(null);
        setForm({ ...emptyForm });
        setImageFile(null);
        setImagePreview("");
        setError("");
    };

    // Update text fields
    const updateField = (name, value) => {
        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // Select image
    
const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
        setError("Only JPG, PNG and WEBP images are allowed.");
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
    setImagePreview(URL.createObjectURL(file));

    console.log("Selected image:", {
        name: file.name,
        type: file.type,
        size: file.size,
    });
};


    // Create multipart FormData
    const buildFormData = () => {
        const formData = new FormData();

        formData.append("title", form.title || "");
        formData.append("slug", form.slug || "");
        formData.append("text", form.text || "");
        formData.append("desc1", form.desc1 || "");
        formData.append("desc2", form.desc2 || "");
        formData.append("desc3", form.desc3 || "");

        // IMPORTANT: Backend expects the field name img1.
        if (imageFile) {
            formData.append("img1", imageFile);
        }

        return formData;
    };

    // Create / Update record
    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");
            setMessage("");

            const formData = buildFormData();

            // Debug: check what is being sent
            console.log("Website page FormData:");

            for (const [key, value] of formData.entries()) {
                console.log(
                    key,
                    value instanceof File ? value.name : value
                );
            }

            if (editingId !== null) {
                await updateWebsitePage(
                    activeTab,
                    editingId,
                    formData
                );

                setMessage("Website page updated successfully.");
            } else {
                await createWebsitePage(
                    activeTab,
                    formData
                );

                setMessage("Website page created successfully.");
            }

            setModalOpen(false);
            setEditingId(null);
            setForm({ ...emptyForm });
            setImageFile(null);
            setImagePreview("");

            await fetchRecords();
        } catch (err) {
            console.error("Website page save error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to save website page."
            );
        } finally {
            setSaving(false);
        }
    };

    // Open delete confirmation
    const confirmDelete = (id) => {
        setDeleteId(id);
    };

    // Cancel delete
    const cancelDelete = () => {
        if (!deleting) {
            setDeleteId(null);
        }
    };

    // Delete record
    const handleDelete = async () => {
        if (deleteId === null) return;

        try {
            setDeleting(true);
            setError("");
            setMessage("");

            await deleteWebsitePage(activeTab, deleteId);

            setRecords((previous) =>
                previous.filter(
                    (record) => record.id !== deleteId
                )
            );

            setDeleteId(null);
            setMessage("Website page deleted successfully.");
        } catch (err) {
            console.error("Website page delete error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to delete website page."
            );
        } finally {
            setDeleting(false);
        }
    };

    return {
        activeTab,
        records,
        form,
        editingId,
        imageFile,
        imagePreview,

        loading,
        saving,
        deleting,

        error,
        message,

        modalOpen,
        deleteId,

        changeTab,
        openAddModal,
        openEditModal,
        closeModal,
        updateField,
        handleImageChange,
        handleSubmit,
        confirmDelete,
        cancelDelete,
        handleDelete,
        getWebsiteImageUrl,
    };
}
