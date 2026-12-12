
"use client";

import { useState } from "react";

import {
    getLeadership,
    saveLeadership as saveLeadershipService,
    deleteLeadership as deleteLeadershipService,
} from "@/services/website/leadershipService";

export default function useLeadership() {
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const fetchLeadership = async () => {
        setLoading(true);

        try {
            const response = await getLeadership();
            return response?.data || [];
        } catch (error) {
            console.error("Fetch Leadership Error:", error);

            throw new Error(
                error.response?.data?.message ||
                "Unable to fetch leadership records"
            );
        } finally {
            setLoading(false);
        }
    };

    const saveLeadership = async (record) => {
        setSaving(true);

        try {
            const formData = new FormData();

            const fields = [
                "id",
                "section_label",
                "title",
                "person_name",
                "designation",
                "organization",
                "desc1",
                "desc2",
                "desc3",
                "status",
                "display_order",
            ];

            fields.forEach((field) => {
                if (record[field] !== undefined && record[field] !== null) {
                    formData.append(field, record[field]);
                }
            });

            if (
                typeof File !== "undefined" &&
                record.profile_image instanceof File
            ) {
                formData.append("profile_image", record.profile_image);
            }

            const response = await saveLeadershipService(formData);

            return response?.data || null;
        } catch (error) {
            console.error("Save Leadership Error:", error);

            throw new Error(
                error.response?.data?.message ||
                "Unable to save leadership record"
            );
        } finally {
            setSaving(false);
        }
    };

    const removeLeadership = async (id) => {
        setDeleting(true);

        try {
            const response = await deleteLeadershipService(id);
            return response;
        } catch (error) {
            console.error("Delete Leadership Error:", error);

            throw new Error(
                error.response?.data?.message ||
                "Unable to delete leadership record"
            );
        } finally {
            setDeleting(false);
        }
    };

    return {
        loading,
        saving,
        deleting,
        fetchLeadership,
        saveLeadership,
        removeLeadership,
    };
}
