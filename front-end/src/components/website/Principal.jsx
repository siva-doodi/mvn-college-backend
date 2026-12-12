
"use client";

import { useEffect, useState } from "react";

import {
    Card,
    TextField,
    AreaField,
    SectionLabel,
    EditorLayout,
    useRecords,
} from "./ui";

import ImageUploader from "./ImageUploader";

import usePrincipal from "@/hooks/website/usePrincipal";
import { validatePrincipal } from "@/utils/principalValidation";
import { getImageUrl } from "@/utils/imageUrl";

const BLANK = {
    section_label: "OUR PRINCIPAL",
    title: "",
    image_title: "",
    designation: "",
    qualification: "",
    organization: "",
    image_subtitle: "",
    image: "",
    desc1: "",
    desc2: "",
    desc3: "",
    status: 1,
    display_order: 0,
};

export default function Principal({ notify = () => {} }) {
    const R = useRecords([BLANK], BLANK);
    const r = R.rec;

    const { loading, saving, fetchPrincipal, savePrincipal } = usePrincipal();

    const [errors, setErrors] = useState({});

    // Fetch existing Principal content
    useEffect(() => {
        const loadPrincipal = async () => {
            try {
                const data = await fetchPrincipal();

                if (data) {
                    Object.keys(BLANK).forEach((key) => {
                        R.patch(key, data[key] ?? BLANK[key]);
                    });

                    // Convert existing image URL for preview
                    if (data.image) {
                        R.patch("image", getImageUrl(data.image));
                    }
                }
            } catch (error) {
                notify(error.message || "Failed to load Principal content");
            }
        };

        loadPrincipal();
    }, []);

    // Update field and clear its validation error
    const updateField = (key, value) => {
        R.patch(key, value);

        setErrors((previous) => ({
            ...previous,
            [key]: "",
        }));
    };

    // Common text field
    const f = (key, label, full = false) => (
        <TextField
            key={key}
            label={label}
            full={full}
            value={r[key] ?? ""}
            onChange={(value) => updateField(key, value)}
            error={errors[key]}
        />
    );

    // Save Principal content
    const save = async () => {
        const validationErrors = validatePrincipal(r);

        setErrors(validationErrors);

        if (Object.keys(validationErrors).length > 0) {
            return;
        }

        try {
            await savePrincipal(r);

            notify("Principal content saved successfully");

            setErrors({});
        } catch (error) {
            notify(error.message || "Failed to save Principal content");
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
                <p className="text-sm font-medium text-slate-500">
                    Loading Principal content...
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <EditorLayout
                title="Principal"
                subtitle="Manage principal information"
                onSave={save}
            >
                <Card>
                    <div className="grid gap-5 md:grid-cols-2">

                        <SectionLabel>
                            Principal Details
                        </SectionLabel>

                        {f("section_label", "Section Label")}

                        {f("title", "Title")}

                        {f("image_title", "Image Title")}

                        {f("designation", "Designation")}

                        {f("qualification", "Qualification")}

                        {f("organization", "Organization")}

                        {f("image_subtitle", "Image Subtitle")}

                        {f("display_order", "Display Order")}

                        {/* Principal Image */}
                        <div className="md:col-span-2">
                            <ImageUploader
                                label="Principal Image"
                                value={r.image}
                                onChange={(value) => updateField("image", value)}
                            />

                            {errors.image && (
                                <p className="mt-2 text-xs font-medium text-red-600">
                                    {errors.image}
                                </p>
                            )}
                        </div>

                        {/* Description 1 */}
                        <AreaField
                            label="Description 1"
                            value={r.desc1}
                            onChange={(value) => updateField("desc1", value)}
                            error={errors.desc1}
                        />

                        {/* Description 2 */}
                        <AreaField
                            label="Description 2"
                            value={r.desc2}
                            onChange={(value) => updateField("desc2", value)}
                            error={errors.desc2}
                        />

                        {/* Description 3 */}
                        <AreaField
                            label="Description 3"
                            value={r.desc3}
                            onChange={(value) => updateField("desc3", value)}
                            error={errors.desc3}
                        />

                    </div>
                </Card>
            </EditorLayout>
        </div>
    );
}
