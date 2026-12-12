
"use client";

import { useState } from "react";
import {
    getAboutUs,
    updateAboutUs,
} from "@/services/website/aboutUsService";

export default function useAboutUs() {
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const fetchAboutUs = async () => {
        setLoading(true);

        try {
            const response = await getAboutUs();

            return response?.data || null;
        } catch (error) {
            console.error("Fetch About Us Error:", error);

            throw new Error(
                error.response?.data?.message ||
                "Unable to fetch About Us content"
            );
        } finally {
            setLoading(false);
        }
    };

    const saveAboutUs = async (record) => {
        setSaving(true);

        try {
            const formData = new FormData();

            const fields = [
                "section_label",
                "title",
                "subtitle",
                "image_title",
                "image_location",
                "desc1",
                "desc2",
                "desc3",
                "stat1_value",
                "stat1_label",
                "stat2_value",
                "stat2_label",
                "stat3_value",
                "stat3_label",
                "status",
            ];

            fields.forEach((field) => {
                formData.append(
                    field,
                    record[field] ?? ""
                );
            });

            // Append image only when a new file is selected.
            if (record.image instanceof File) {
                formData.append("image", record.image);
            }

            const response = await updateAboutUs(formData);

            return response?.data || null;
        } catch (error) {
            console.error("Save About Us Error:", error);

            throw new Error(
                error.response?.data?.message ||
                "Unable to save About Us content"
            );
        } finally {
            setSaving(false);
        }
    };

    return {
        loading,
        saving,
        fetchAboutUs,
        saveAboutUs,
    };
}
