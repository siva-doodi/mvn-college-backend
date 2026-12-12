
"use client";

import { useState } from "react";
import {
    getPrincipal,
    updatePrincipal,
} from "@/services/website/principalService";

export default function usePrincipal() {
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const fetchPrincipal = async () => {
        setLoading(true);

        try {
            const response = await getPrincipal();
            return response?.data || null;
        } catch (error) {
            console.error("Fetch Principal Error:", error);

            throw new Error(
                error.response?.data?.message ||
                "Unable to fetch Principal content"
            );
        } finally {
            setLoading(false);
        }
    };

    const savePrincipal = async (record) => {
        setSaving(true);

        try {
            const formData = new FormData();

            const fields = [
                "section_label",
                "title",
                "designation",
                "qualification",
                "image_title",
                "image_subtitle",
                "desc1",
                "desc2",
                "desc3",
                "organization",
                "status",
                "display_order",
            ];

            fields.forEach((field) => {
                formData.append(field, record[field] ?? "");
            });

            // Upload only when a new image file is selected.
            // Existing image URL is already stored in the database.
            if (
                typeof File !== "undefined" &&
                record.image instanceof File
            ) {
                formData.append("image", record.image);
            }

            const response = await updatePrincipal(formData);

            return response?.data || null;
        } catch (error) {
            console.error("Save Principal Error:", error);

            throw new Error(
                error.response?.data?.message ||
                "Unable to save Principal content"
            );
        } finally {
            setSaving(false);
        }
    };

    return {
        loading,
        saving,
        fetchPrincipal,
        savePrincipal,
    };
}
