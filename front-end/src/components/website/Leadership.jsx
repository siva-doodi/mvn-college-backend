
"use client";

import { useEffect, useState } from "react";

import {
    Card,
    TextField,
    AreaField,
    SectionLabel,
    EditorLayout,
} from "./ui";

import ImageUploader from "./ImageUploader";

import useLeadership from "@/hooks/website/useLeadership";
import { validateLeadership } from "@/utils/leadershipValidation";
import { getImageUrl } from "@/utils/imageUrl";

const BLANK = {
    section_label: "OUR LEADERSHIP",
    title: "",
    person_name: "",
    designation: "",
    organization: "",
    desc1: "",
    desc2: "",
    desc3: "",
    profile_image: "",
    status: 1,
    display_order: 0,
};

const createKey = () =>
    `new-${Date.now()}-${Math.random().toString(36).slice(2)}`;

export default function Leadership({ notify = () => {} }) {
    const {
        loading,
        saving,
        deleting,
        fetchLeadership,
        saveLeadership,
        removeLeadership,
    } = useLeadership();

    const [records, setRecords] = useState([]);
    const [errors, setErrors] = useState({});
    const [loaded, setLoaded] = useState(false);

    // Fetch leadership records
    useEffect(() => {
        let active = true;

        const loadRecords = async () => {
            try {
                const data = await fetchLeadership();

                if (!active) return;

                const formattedRecords = data.map((item) => ({
                    ...BLANK,
                    ...item,
                    _key: String(item.id),
                    profile_image: getImageUrl(item.profile_image),
                }));

                setRecords(formattedRecords);
            } catch (error) {
                if (active) {
                    notify(error.message || "Failed to load leadership records");
                }
            } finally {
                if (active) setLoaded(true);
            }
        };

        loadRecords();

        return () => {
            active = false;
        };
    }, []);

    // Update a record field
    const updateRecord = (key, field, value) => {
        setRecords((previous) =>
            previous.map((record) =>
                record._key === key
                    ? { ...record, [field]: value }
                    : record
            )
        );

        setErrors((previous) => ({
            ...previous,
            [key]: {
                ...previous[key],
                [field]: "",
            },
        }));
    };

    // Add new leadership record
    const addRecord = () => {
        const newRecord = {
            ...BLANK,
            _key: createKey(),
            display_order: records.length + 1,
        };

        setRecords((previous) => [...previous, newRecord]);

        setErrors((previous) => ({
            ...previous,
            [newRecord._key]: {},
        }));
    };

    // Save one record
    const saveOne = async (record) => {
        const validationErrors = validateLeadership(record);

        setErrors((previous) => ({
            ...previous,
            [record._key]: validationErrors,
        }));

        if (Object.keys(validationErrors).length > 0) {
            return false;
        }

        try {
            const savedData = await saveLeadership(record);

            if (!savedData) {
                throw new Error("Unable to save leadership record");
            }

            setRecords((previous) =>
                previous.map((item) =>
                    item._key === record._key
                        ? {
                            ...item,
                            ...savedData,
                            _key: String(savedData.id),
                            profile_image: getImageUrl(
                                savedData.profile_image || item.profile_image
                            ),
                        }
                        : item
                )
            );

            setErrors((previous) => ({
                ...previous,
                [record._key]: {},
                [String(savedData.id)]: {},
            }));

            return true;
        } catch (error) {
            notify(error.message || "Failed to save leadership record");
            return false;
        }
    };

    // Save all records
    const saveAll = async () => {
        let allSaved = true;

        for (const record of records) {
            const success = await saveOne(record);

            if (!success) {
                allSaved = false;
            }
        }

        if (allSaved && records.length > 0) {
            notify("Leadership records saved successfully");
        }
    };

    // Delete record
    const deleteRecord = async (record) => {
        if (!record.id) {
            setRecords((previous) =>
                previous.filter((item) => item._key !== record._key)
            );

            setErrors((previous) => {
                const updated = { ...previous };
                delete updated[record._key];
                return updated;
            });

            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to delete this leadership record?"
        );

        if (!confirmed) return;

        try {
            await removeLeadership(record.id);

            setRecords((previous) =>
                previous.filter((item) => item._key !== record._key)
            );

            notify("Leadership record deleted successfully");
        } catch (error) {
            notify(error.message || "Failed to delete leadership record");
        }
    };

    const field = (record, label, key) => (
        <TextField
            key={key}
            label={label}
            value={record[key] ?? ""}
            onChange={(value) =>
                updateRecord(record._key, key, value)
            }
            error={errors[record._key]?.[key]}
        />
    );

    if (loading && !loaded) {
        return (
            <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
                <p className="text-sm font-medium text-slate-500">
                    Loading leadership records...
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <EditorLayout
                title="Leadership"
                subtitle="Manage college leadership information"
                onSave={saveAll}
            >
                <div className="space-y-5">
                    {records.length === 0 && (
                        <Card>
                            <div className="py-8 text-center">
                                <p className="text-sm text-slate-500">
                                    No leadership records found.
                                </p>
                                <button
                                    type="button"
                                    onClick={addRecord}
                                    className="mt-4 rounded-lg bg-[#075e59] px-5 py-2.5 text-sm font-semibold text-white"
                                >
                                    Add First Leadership
                                </button>
                            </div>
                        </Card>
                    )}

                    {records.map((record, index) => (
                        <Card key={record._key}>
                            <div className="space-y-5">

                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <SectionLabel>
                                        Leadership {index + 1}
                                    </SectionLabel>
                                </div>

                                <div className="grid gap-5 md:grid-cols-2">
                                    {field(record, "Section Label", "section_label")}
                                    {field(record, "Title", "title")}
                                    {field(record, "Person Name", "person_name")}
                                    {field(record, "Designation", "designation")}
                                    {field(record, "Organization", "organization")}
                                    {field(record, "Display Order", "display_order")}

                                    <div className="md:col-span-2">
                                        <ImageUploader
                                            label="Profile Image"
                                            value={record.profile_image}
                                            onChange={(value) =>
                                                updateRecord(
                                                    record._key,
                                                    "profile_image",
                                                    value
                                                )
                                            }
                                        />

                                        {errors[record._key]?.profile_image && (
                                            <p className="mt-2 text-xs font-medium text-red-600">
                                                {errors[record._key].profile_image}
                                            </p>
                                        )}
                                    </div>

                                    <AreaField
                                        label="Description 1"
                                        value={record.desc1}
                                        onChange={(value) =>
                                            updateRecord(record._key, "desc1", value)
                                        }
                                        error={errors[record._key]?.desc1}
                                    />

                                    <AreaField
                                        label="Description 2"
                                        value={record.desc2}
                                        onChange={(value) =>
                                            updateRecord(record._key, "desc2", value)
                                        }
                                        error={errors[record._key]?.desc2}
                                    />

                                    <AreaField
                                        label="Description 3"
                                        value={record.desc3}
                                        onChange={(value) =>
                                            updateRecord(record._key, "desc3", value)
                                        }
                                        error={errors[record._key]?.desc3}
                                    />

                                    <div className="flex items-center gap-3">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(Number(record.status))}
                                            onChange={(event) =>
                                                updateRecord(
                                                    record._key,
                                                    "status",
                                                    event.target.checked ? 1 : 0
                                                )
                                            }
                                            className="h-4 w-4 accent-[#075e59]"
                                        />
                                        <label className="text-sm font-medium text-slate-700">
                                            Active
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </EditorLayout>

            {saving && (
                <p className="text-right text-sm text-slate-500">
                    Saving leadership records...
                </p>
            )}
        </div>
    );
}
