
"use client";

import { useParams } from "next/navigation";
import useOrganizationDetails from "@/hooks/useOrganizationDetails";

import {
    Card,
    TextField,
    AreaField,
    SectionLabel,
    EditorLayout,
} from "@/components/website/ui";

import ImageUploader from "@/components/website/ImageUploader";

export default function OrganizationDetailsEditor() {
    const params = useParams();
    const slug = params?.slug;

    const {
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
    } = useOrganizationDetails(slug);

    if (loading) {
        return (
            <div className="flex min-h-[300px] items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
            </div>
        );
    }

    return (
        <EditorLayout
            title="Organization Details"
            subtitle={`Manage members for ${organization?.slug || slug}`}
            onSave={saveRecord}
        >
            <div className="space-y-6">

                {error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                        {success}
                    </div>
                )}

                {rows.map((member, index) => (
                    <Card key={member.localId}>
                        <div className="flex items-center justify-between gap-3">
                            <SectionLabel>
                                Member {index + 1}
                            </SectionLabel>

                            {rows.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => removeMember(index)}
                                    className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                                >
                                    Remove
                                </button>
                            )}
                        </div>

                        <div className="mt-5 space-y-5">

                            <TextField
                                label="Title"
                                value={member.title || ""}
                                onChange={(value) =>
                                    updateField(index, "title", value)
                                }
                                error={errors[index]?.title}
                                full
                            />

                            <TextField
                                label="Designation"
                                value={member.designation || ""}
                                onChange={(value) =>
                                    updateField(index, "designation", value)
                                }
                                error={errors[index]?.designation}
                                full
                            />

                            <AreaField
                                label="Description 1"
                                value={member.desc1 || ""}
                                onChange={(value) =>
                                    updateField(index, "desc1", value)
                                }
                                rows={5}
                                error={errors[index]?.desc1}
                            />

                            <AreaField
                                label="Description 2"
                                value={member.desc2 || ""}
                                onChange={(value) =>
                                    updateField(index, "desc2", value)
                                }
                                rows={5}
                                error={errors[index]?.desc2}
                            />

                            <AreaField
                                label="Description 3"
                                value={member.desc3 || ""}
                                onChange={(value) =>
                                    updateField(index, "desc3", value)
                                }
                                rows={5}
                                error={errors[index]?.desc3}
                            />

                            <div>
                                <ImageUploader
                                    label="Member Image"
                                    value={member.img1}
                                    onChange={(value) =>
                                        updateField(index, "img1", value)
                                    }
                                />

                                {errors[index]?.img1 && (
                                    <p className="mt-2 text-sm text-red-500">
                                        {errors[index].img1}
                                    </p>
                                )}
                            </div>
                        </div>
                    </Card>
                ))}

                <button
                    type="button"
                    onClick={addMember}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50 px-4 py-4 text-sm font-semibold text-indigo-700 transition hover:border-indigo-500 hover:bg-indigo-100"
                >
                    <span className="text-xl">+</span>
                    Add Member
                </button>

                <div className="text-sm text-gray-500">
                    Total members: {rows.length}
                </div>

                {saving && (
                    <p className="text-sm text-gray-500">
                        Saving organization members...
                    </p>
                )}
            </div>
        </EditorLayout>
    );
}
