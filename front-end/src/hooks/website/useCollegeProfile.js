
"use client";

import { useCallback, useEffect, useState } from "react";

import {
    getCollegeProfile,
    updateCollegeProfile,
} from "@/services/website/collegeProfileService";

import {
    validateCollegeProfile,
} from "@/utils/collegeProfileValidation";

// Logo fields: images only
const LOGO_FIELDS = [
    "college_logo",
    "university_logo",
];

// Banner fields: images and videos
const BANNER_FIELDS = [
    "bannerimg1",
    "bannerimg2",
    "bannerimg3",
    "bannerimg4",
    "bannerimg5",
    "bannerimg6",
    "bannerimg7",
];

// All media fields
const MEDIA_FIELDS = [
    ...LOGO_FIELDS,
    ...BANNER_FIELDS,
];

const IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
];

const VIDEO_TYPES = [
    "video/mp4",
    "video/webm",
    "video/ogg",
    "video/quicktime",
    "video/x-m4v",
];

const MAX_FILE_SIZE = 50 * 1024 * 1024;

function isValidImage(file) {
    return IMAGE_TYPES.includes(file.type);
}

function isValidVideo(file) {
    return VIDEO_TYPES.includes(file.type);
}

function isValidBannerMedia(file) {
    return isValidImage(file) || isValidVideo(file);
}

function validateMediaFiles(files = {}) {
    const mediaErrors = {};

    // Logos must be images only
    LOGO_FIELDS.forEach((field) => {
        const file = files[field];

        if (!file) return;

        if (!isValidImage(file)) {
            mediaErrors[field] = "Please select a valid image file.";
        } else if (file.size > MAX_FILE_SIZE) {
            mediaErrors[field] = "File size must not exceed 50 MB.";
        }
    });

    // Banners can be images or videos
    BANNER_FIELDS.forEach((field) => {
        const file = files[field];

        if (!file) return;

        if (!isValidBannerMedia(file)) {
            mediaErrors[field] =
                "Banner must be an image or supported video file.";
        } else if (file.size > MAX_FILE_SIZE) {
            mediaErrors[field] = "File size must not exceed 50 MB.";
        }
    });

    return mediaErrors;
}

export default function useCollegeProfile() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});
    const [error, setError] = useState("");

    // ========================================
    // FETCH PROFILE
    // ========================================

    const fetchProfile = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getCollegeProfile();

            if (!response?.success || !response?.data) {
                throw new Error(
                    response?.message || "College profile not found."
                );
            }

            setProfile(response.data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to fetch college profile."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    // ========================================
    // SAVE PROFILE
    // ========================================

    const saveProfile = async (formData, files = {}) => {
        // Validate text fields and existing logo requirements.
        // Video banners are excluded from the old image-only validator.
        const validationFiles = { ...files };

        BANNER_FIELDS.forEach((field) => {
            const file = validationFiles[field];

            if (file && isValidVideo(file)) {
                delete validationFiles[field];
            }
        });

        const validationErrors = validateCollegeProfile(
            formData,
            validationFiles
        );

        // Validate all selected media files separately.
        const mediaErrors = validateMediaFiles(files);

        const combinedErrors = {
            ...validationErrors,
            ...mediaErrors,
        };

        setErrors(combinedErrors);

        if (Object.keys(combinedErrors).length > 0) {
            return {
                success: false,
                validation: true,
            };
        }

        if (!formData?.id) {
            return {
                success: false,
                message: "College profile ID is missing.",
            };
        }

        try {
            setSaving(true);
            setError("");

            const payload = new FormData();

            // Append normal text fields
            Object.entries(formData).forEach(([key, value]) => {
                if (
                    key === "id" ||
                    key === "created_at" ||
                    key === "updated_at" ||
                    MEDIA_FIELDS.includes(key)
                ) {
                    return;
                }

                if (value !== null && value !== undefined) {
                    payload.append(key, String(value));
                }
            });

            // Append selected logo and banner files
            MEDIA_FIELDS.forEach((field) => {
                const file = files[field];

                if (file instanceof File) {
                    payload.append(field, file, file.name);
                }
            });

            // Debug upload details
            console.log("========== COLLEGE PROFILE UPLOAD ==========");

            for (const [key, value] of payload.entries()) {
                if (value instanceof File) {
                    console.log(key, {
                        name: value.name,
                        type: value.type,
                        size: value.size,
                    });
                } else {
                    console.log(key, value);
                }
            }

            console.log("=============================================");

            const response = await updateCollegeProfile(
                formData.id,
                payload
            );

            if (!response?.success) {
                throw new Error(
                    response?.message || "College profile update failed."
                );
            }

            setProfile(response.data);
            setErrors({});

            return {
                success: true,
                message: response.message,
            };
        } catch (err) {
            console.error("College profile save error:", err);

            const message =
                err.response?.data?.message ||
                err.message ||
                "Unable to update college profile.";

            setError(message);

            return {
                success: false,
                message,
            };
        } finally {
            setSaving(false);
        }
    };

    return {
        profile,
        setProfile,
        loading,
        saving,
        errors,
        setErrors,
        error,
        fetchProfile,
        saveProfile,
    };
}
