
"use client";

import { useCallback, useEffect, useState } from "react";
import {
    getCollegeProfile,
    updateCollegeProfile,
} from "@/services/collegeProfileService";
import { validateCollegeProfile } from "@/utils/collegeProfileValidation";

const initialFormData = {
    college_name: "",
    college_name_telugu: "",
    college_logo: "",
    university_logo: "",
    affiliation: "",
    accreditation: "",
    recognition: "",
    identification: "",
    address: "",
};

const getErrorMessage = (error) => {
    return (
        error.response?.data?.message ||
        error.message ||
        "Something went wrong. Please try again."
    );
};

export default function useCollegeProfile() {
    const [profileId, setProfileId] = useState(null);

    const [formData, setFormData] = useState(initialFormData);
    const [originalData, setOriginalData] = useState(initialFormData);

    const [collegeLogoFile, setCollegeLogoFile] = useState(null);
    const [universityLogoFile, setUniversityLogoFile] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [validationErrors, setValidationErrors] = useState({});

    // FETCH COLLEGE PROFILE
    const fetchProfile = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            setSuccess("");

            const response = await getCollegeProfile();

            const profile = response?.data?.profile || response?.data;

            if (!profile || !profile.id) {
                throw new Error("College profile data not found.");
            }

            const populatedData = {
                college_name: profile.college_name || "",
                college_name_telugu: profile.college_name_telugu || "",
                college_logo: profile.college_logo || "",
                university_logo: profile.university_logo || "",
                affiliation: profile.affiliation || "",
                accreditation: profile.accreditation || "",
                recognition: profile.recognition || "",
                identification: profile.identification || "",
                address: profile.address || "",
            };

            setProfileId(profile.id);

            setFormData(populatedData);
            setOriginalData(populatedData);

            setCollegeLogoFile(null);
            setUniversityLogoFile(null);

            setValidationErrors({});
        } catch (err) {
            console.error("Fetch college profile error:", err);
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    // TEXT FIELD CHANGE
    const handleChange = (field, value) => {
        setFormData((previous) => ({
            ...previous,
            [field]: value,
        }));

        setValidationErrors((previous) => ({
            ...previous,
            [field]: "",
        }));

        setError("");
        setSuccess("");
    };

    // IMAGE FILE VALIDATION AND SELECTION
    const handleLogoChange = (field, file) => {
        if (!file) return;

        setError("");
        setSuccess("");

        if (
            field !== "college_logo" &&
            field !== "university_logo"
        ) {
            return;
        }

        const setFile =
            field === "college_logo"
                ? setCollegeLogoFile
                : setUniversityLogoFile;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        // Validate file type
        if (!allowedTypes.includes(file.type)) {
            setFile(null);

            setValidationErrors((previous) => ({
                ...previous,
                [field]: "Only JPG, PNG and WEBP images are allowed.",
            }));

            return;
        }

        // Validate file size (5 MB)
        if (file.size > 5 * 1024 * 1024) {
            setFile(null);

            setValidationErrors((previous) => ({
                ...previous,
                [field]: "Image size must not exceed 5 MB.",
            }));

            return;
        }

        // Store selected file
        setFile(file);

        // Clear previous validation error
        setValidationErrors((previous) => ({
            ...previous,
            [field]: "",
        }));
    };

    // SUBMIT COLLEGE PROFILE
    const handleSubmit = async (event) => {
        event.preventDefault();

        if (saving) return;

        setError("");
        setSuccess("");

        // IMPORTANT:
        // Pass selected image files to validation.
        const errors = validateCollegeProfile(formData, {
            college_logo: collegeLogoFile,
            university_logo: universityLogoFile,
        });

        setValidationErrors(errors);

        // Stop submission if any validation error exists
        if (Object.values(errors).some(Boolean)) {
            setError("Please fill in all required fields correctly.");
            return;
        }

        if (!profileId) {
            setError("College profile ID is missing.");
            return;
        }

        try {
            setSaving(true);

            const payload = new FormData();

            // Append text fields
            Object.entries(formData).forEach(([key, value]) => {
                if (
                    key !== "college_logo" &&
                    key !== "university_logo"
                ) {
                    payload.append(
                        key,
                        String(value ?? "").trim()
                    );
                }
            });

            // Append college logo only when a new file is selected
            if (collegeLogoFile) {
                payload.append("college_logo", collegeLogoFile);
            }

            // Append university logo only when a new file is selected
            if (universityLogoFile) {
                payload.append("university_logo", universityLogoFile);
            }

            const response = await updateCollegeProfile(
                profileId,
                payload
            );

            const updatedProfile =
                response?.data?.profile || response?.data;

            // Update form with latest backend values
            const updatedData = {
                ...formData,

                college_logo:
                    updatedProfile?.college_logo ||
                    formData.college_logo,

                university_logo:
                    updatedProfile?.university_logo ||
                    formData.university_logo,
            };

            setFormData(updatedData);
            setOriginalData(updatedData);

            // Clear selected files after successful update
            setCollegeLogoFile(null);
            setUniversityLogoFile(null);

            setValidationErrors({});

            setSuccess(
                response?.message ||
                "College profile updated successfully."
            );
        } catch (err) {
            console.error("Update college profile error:", err);

            const backendErrors = err.response?.data?.errors;

            if (
                backendErrors &&
                typeof backendErrors === "object"
            ) {
                setValidationErrors(backendErrors);
            }

            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    // RESET FORM
    const resetForm = () => {
        setFormData(originalData);

        setCollegeLogoFile(null);
        setUniversityLogoFile(null);

        setValidationErrors({});
        setError("");
        setSuccess("");
    };

    // DISMISS ERROR
    const clearError = () => {
        setError("");
    };

    return {
        profileId,
        formData,

        loading,
        saving,

        error,
        success,
        validationErrors,

        collegeLogoFile,
        universityLogoFile,

        handleChange,
        handleLogoChange,
        handleSubmit,

        resetForm,
        fetchProfile,
        clearError,
    };
}
