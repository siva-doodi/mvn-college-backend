"use client";

import useCollegeContact from "@/hooks/website/useCollegeContact";

import {
    Card,
    TextField,
    AreaField,
    SectionLabel,
    EditorLayout,
} from "@/components/website/ui";

export default function CollegeContactPage() {
    const {
        form,
        errors,
        loading,
        saving,
        error,
        success,
        handleChange,
        handleSubmit,
    } = useCollegeContact();

    const fields = [
        {
            name: "college_name",
            label: "College Name",
            placeholder: "Enter college name",
            required: true,
        },
        {
            name: "city",
            label: "City",
            placeholder: "Enter city",
        },
        {
            name: "district",
            label: "District",
            placeholder: "Enter district",
        },
        {
            name: "state",
            label: "State",
            placeholder: "Enter state",
        },
        {
            name: "pincode",
            label: "Pincode",
            placeholder: "Enter 6 digit pincode",
            maxLength: 6,
        },
    ];

    const phoneFields = [
        {
            name: "phone",
            label: "Primary Phone",
            placeholder: "Enter primary phone",
        },
        {
            name: "phone2",
            label: "Secondary Phone",
            placeholder: "Enter secondary phone",
        },
        {
            name: "alternate_phone",
            label: "Alternate Phone",
            placeholder: "Enter alternate phone",
        },
    ];

    const emailFields = [
        {
            name: "email",
            label: "Primary Email",
            placeholder: "Enter primary email",
        },
        {
            name: "email2",
            label: "Secondary Email",
            placeholder: "Enter secondary email",
        },
        {
            name: "email3",
            label: "Alternate Email",
            placeholder: "Enter alternate email",
        },
    ];

    const renderFields = (items) =>
        items.map((field) => (
            <TextField
                key={field.name}
                label={field.label}
                name={field.name}
                value={form[field.name] || ""}
                onChange={(value) =>
                    handleChange(field.name, value)
                }
                placeholder={field.placeholder}
                required={field.required}
                error={errors[field.name]}
                maxLength={field.maxLength}
                full
            />
        ));

    if (loading) {
        return (
            <div className="flex min-h-[300px] items-center justify-center">
                <p className="text-sm text-slate-500">
                    Loading college contact...
                </p>
            </div>
        );
    }

    return (
        <EditorLayout
            title="College Contact"
            subtitle="Manage college contact information"
            onSave={handleSubmit}
        >
            <div className="space-y-6">

                {/* Messages */}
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

                {/* College Information */}
                <Card>
                    <div className="space-y-5">
                        <SectionLabel>
                            College Information
                        </SectionLabel>

                        <div className="grid gap-5 md:grid-cols-2">
                            {renderFields(fields)}

                            <div className="md:col-span-2">
                                <AreaField
                                    label="Complete Address"
                                    value={form.address}
                                    onChange={(value) =>
                                        handleChange("address", value)
                                    }
                                    placeholder="Enter complete college address"
                                    required
                                    error={errors.address}
                                    rows={4}
                                />
                            </div>
                        </div>
                    </div>
                </Card>

                {/* Phone Numbers */}
                <Card>
                    <div className="space-y-5">
                        <SectionLabel>
                            Phone Numbers
                        </SectionLabel>

                        <div className="grid gap-5 md:grid-cols-2">
                            {renderFields(phoneFields)}
                        </div>
                    </div>
                </Card>

                {/* Email Addresses */}
                <Card>
                    <div className="space-y-5">
                        <SectionLabel>
                            Email Addresses
                        </SectionLabel>

                        <div className="grid gap-5 md:grid-cols-2">
                            {renderFields(emailFields)}
                        </div>
                    </div>
                </Card>

                {saving && (
                    <p className="text-sm text-slate-500">
                        Saving college contact details...
                    </p>
                )}
            </div>
        </EditorLayout>
    );
}