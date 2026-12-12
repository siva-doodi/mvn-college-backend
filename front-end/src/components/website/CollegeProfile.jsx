
"use client";

import { useEffect, useState } from "react";
import useCollegeProfile from "@/hooks/website/useCollegeProfile";

const API_ORIGIN = (
    process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000"
).replace(/\/$/, "");

const IMAGE_FIELDS = [
    "college_logo",
    "university_logo",
    "bannerimg1",
    "bannerimg2",
    "bannerimg3",
    "bannerimg4",
    "bannerimg5",
    "bannerimg6",
    "bannerimg7",
];

const BANNER_FIELDS = IMAGE_FIELDS.slice(2);

const MAX_FILE_SIZE = 50 * 1024 * 1024;

const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

const labelClass = "text-sm font-semibold text-slate-700";

// ============================================
// MEDIA HELPERS
// ============================================

function getMediaUrl(value) {
    if (!value) return "";

    if (/^https?:\/\//i.test(value)) {
        return value;
    }

    return `${API_ORIGIN}${value.startsWith("/") ? "" : "/"}${value}`;
}

function isVideo(src = "") {
    return /\.(mp4|webm|ogg|mov|m4v)(?:[?#]|$)/i.test(src);
}

function isAllowedImage(file) {
    return [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
    ].includes(file.type);
}

function isAllowedVideo(file) {
    return [
        "video/mp4",
        "video/webm",
        "video/ogg",
        "video/quicktime",
        "video/x-m4v",
    ].includes(file.type);
}

// ============================================
// TEXT FIELD
// ============================================

function Field({
    label,
    name,
    value,
    onChange,
    error,
    maxLength,
    multiline = false,
}) {
    const Component = multiline ? "textarea" : "input";

    return (
        <div>
            <label htmlFor={name} className={labelClass}>
                {label} <span className="text-rose-500">*</span>
            </label>

            <Component
                id={name}
                name={name}
                value={value ?? ""}
                onChange={onChange}
                maxLength={maxLength}
                rows={multiline ? 3 : undefined}
                className={`${inputClass} ${
                    error
                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                        : ""
                }`}
                placeholder={`Enter ${label.toLowerCase()}`}
            />

            <div className="mt-1 flex justify-between gap-2">
                {error ? (
                    <p className="text-xs text-rose-600">{error}</p>
                ) : (
                    <span />
                )}

                {maxLength && (
                    <span className="text-xs text-slate-400">
                        {(value || "").length}/{maxLength}
                    </span>
                )}
            </div>
        </div>
    );
}

// ============================================
// IMAGE / VIDEO UPLOAD FIELD
// ============================================

function ImageField({
    label,
    name,
    file,
    existingImage,
    onChange,
    onRemove,
    error,
    required = false,
    allowVideo = false,
}) {
    const [preview, setPreview] = useState("");
    const [previewIsVideo, setPreviewIsVideo] = useState(false);

    useEffect(() => {
        if (!file) {
            const url = existingImage
                ? getMediaUrl(existingImage)
                : "";

            setPreview(url);
            setPreviewIsVideo(isVideo(url));

            return;
        }

        const objectUrl = URL.createObjectURL(file);

        setPreview(objectUrl);
        setPreviewIsVideo(file.type.startsWith("video/"));

        return () => URL.revokeObjectURL(objectUrl);
    }, [file, existingImage]);

    const handleFileChange = (event) => {
        const selectedFile = event.target.files?.[0];

        if (!selectedFile) return;

        const validFile = allowVideo
            ? isAllowedImage(selectedFile) || isAllowedVideo(selectedFile)
            : isAllowedImage(selectedFile);

        if (!validFile) {
            alert(
                allowVideo
                    ? "Please select a valid image or video."
                    : "Please select a valid image."
            );

            event.target.value = "";
            return;
        }

        if (selectedFile.size > MAX_FILE_SIZE) {
            alert("File size must not exceed 50 MB.");
            event.target.value = "";
            return;
        }

        onChange(name, selectedFile);
        event.target.value = "";
    };

    return (
        <div>
            <label className={labelClass}>
                {label}

                {required && (
                    <span className="ml-1 text-rose-500">*</span>
                )}
            </label>

            <div
                className={`mt-2 rounded-xl border-2 border-dashed p-4 transition ${
                    error
                        ? "border-rose-400 bg-rose-50"
                        : "border-slate-300 bg-slate-50 hover:border-indigo-400"
                }`}
            >
                {/* MEDIA PREVIEW */}

                {preview ? (
                    previewIsVideo ? (
                        <video
                            key={preview}
                            src={preview}
                            controls
                            muted
                            playsInline
                            preload="metadata"
                            className="mx-auto h-36 w-full rounded-lg bg-black object-contain"
                        />
                    ) : (
                        <img
                            key={preview}
                            src={preview}
                            alt={label}
                            className="mx-auto h-36 w-full rounded-lg bg-white object-contain"
                        />
                    )
                ) : (
                    <div className="grid h-36 place-items-center text-center text-sm text-slate-400">
                        <div>
                            <svg
                                className="mx-auto mb-2 h-9 w-9"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="1.5"
                                    d="M4 16l4.5-4.5a2 2 0 012.8 0L16 16m-2-2l1.5-1.5a2 2 0 012.8 0L20 14m-9-7h.01M4 5h16v14H4z"
                                />
                            </svg>

                            <p>
                                Choose {allowVideo ? "an image or video" : "an image"}
                            </p>

                            <p className="mt-1 text-xs">
                                {allowVideo
                                    ? "PNG, JPG, WEBP, GIF, MP4, WEBM, OGG or MOV"
                                    : "PNG, JPG, WEBP or GIF"}
                            </p>

                            <p className="mt-1 text-xs">
                                Maximum file size: 50 MB
                            </p>
                        </div>
                    </div>
                )}

                {/* FILE INPUT */}

                <div className="mt-3 flex flex-wrap gap-2">
                    <label className="flex flex-1 cursor-pointer items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                        {file || existingImage
                            ? "Change media"
                            : "Choose media"}

                        <input
                            type="file"
                            accept={
                                allowVideo
                                    ? "image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/ogg,video/quicktime,video/x-m4v"
                                    : "image/png,image/jpeg,image/webp,image/gif"
                            }
                            className="hidden"
                            onChange={handleFileChange}
                        />
                    </label>

                    {(file || existingImage) && (
                        <button
                            type="button"
                            onClick={() => onRemove(name)}
                            className="rounded-lg border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                        >
                            Remove
                        </button>
                    )}
                </div>

                {file && (
                    <p className="mt-2 truncate text-center text-xs text-slate-500">
                        {file.name}
                    </p>
                )}

                {!file && existingImage && (
                    <p className="mt-2 text-center text-xs text-emerald-700">
                        Existing {previewIsVideo ? "video" : "image"} saved on server
                    </p>
                )}
            </div>

            {error && (
                <p className="mt-1 text-xs text-rose-600">{error}</p>
            )}
        </div>
    );
}

// ============================================
// SECTION
// ============================================

function Section({ title, description, children }) {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6">
                <h2 className="text-lg font-bold text-slate-900">
                    {title}
                </h2>

                {description && (
                    <p className="mt-1 text-sm text-slate-500">
                        {description}
                    </p>
                )}
            </div>

            {children}
        </section>
    );
}

// ============================================
// MAIN COLLEGE PROFILE
// ============================================

export default function CollegeProfile() {
    const {
        profile,
        setProfile,
        loading,
        saving,
        errors,
        setErrors,
        error,
        fetchProfile,
        saveProfile,
    } = useCollegeProfile();

    const [files, setFiles] = useState({});
    const [toast, setToast] = useState("");
    const [showJson, setShowJson] = useState(false);

    useEffect(() => {
        if (!toast) return;

        const timer = setTimeout(() => setToast(""), 3000);

        return () => clearTimeout(timer);
    }, [toast]);

    // ========================================
    // TEXT CHANGE
    // ========================================

    const handleChange = (event) => {
        const { name, value } = event.target;

        setProfile((previous) => ({
            ...previous,
            [name]: value,
        }));

        if (errors[name]) {
            setErrors((previous) => ({
                ...previous,
                [name]: "",
            }));
        }
    };

    // ========================================
    // IMAGE / VIDEO CHANGE
    // ========================================

    const handleImageChange = (name, file) => {
        if (!file) return;

        console.log("Selected media:", name, file);
        console.log("Is File:", file instanceof File);
        console.log("File type:", file.type);
        console.log("File size:", file.size);

        setFiles((previous) => ({
            ...previous,
            [name]: file,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: "",
        }));
    };

    // ========================================
    // REMOVE IMAGE / VIDEO
    // ========================================

    const handleImageRemove = (name) => {
        setFiles((previous) => ({
            ...previous,
            [name]: null,
        }));

        setProfile((previous) => ({
            ...previous,
            [name]: "",
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: "",
        }));
    };

    // ========================================
    // ACTIVE STATUS
    // ========================================

    const handleActiveChange = (event) => {
        setProfile((previous) => ({
            ...previous,
            is_active: event.target.checked,
        }));
    };

    // ========================================
    // SAVE PROFILE
    // ========================================

    const handleSave = async (event) => {
        event.preventDefault();

        const result = await saveProfile(profile, files);

        if (result.success) {
            setFiles({});
            setToast(result.message);
            return;
        }

        setToast(
            result.validation
                ? "Please fix the validation errors."
                : result.message || "Unable to save college profile."
        );

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    // ========================================
    // LOADING
    // ========================================

    if (loading) {
        return (
            <div className="grid min-h-[400px] place-items-center">
                <div className="text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />

                    <p className="mt-4 text-sm font-medium text-slate-500">
                        Loading college profile...
                    </p>
                </div>
            </div>
        );
    }

    // ========================================
    // ERROR
    // ========================================

    if (!profile && error) {
        return (
            <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
                <h2 className="text-lg font-bold text-slate-900">
                    Unable to load college profile
                </h2>

                <p className="mt-2 text-sm text-rose-600">
                    {error}
                </p>

                <button
                    type="button"
                    onClick={fetchProfile}
                    className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                    Retry
                </button>
            </div>
        );
    }

    if (!profile) return null;

    // ========================================
    // UI
    // ========================================

    return (
        <div className="space-y-6">

            {/* PAGE HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        College Profile
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Manage your college information and website branding.
                    </p>
                </div>

                <div className="flex gap-3">
                   

                    <button
                        type="submit"
                        form="college-profile-form"
                        disabled={saving}
                        className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 hover:opacity-90 disabled:opacity-60"
                    >
                        {saving ? "Saving..." : "Save changes"}
                    </button>
                </div>
            </div>

            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {error}
                </div>
            )}

            <form
                id="college-profile-form"
                onSubmit={handleSave}
                className="space-y-6"
                noValidate
            >

                {/* BASIC INFORMATION */}

                <Section
                    title="Basic information"
                    description="Update your official college details."
                >
                    <div className="grid gap-5 md:grid-cols-2">
                        <div className="md:col-span-2">
                            <Field
                                label="College name"
                                name="college_name"
                                value={profile.college_name}
                                onChange={handleChange}
                                error={errors.college_name}
                                maxLength={255}
                            />
                        </div>

                        <div className="md:col-span-2">
                            <Field
                                label="College name (Telugu)"
                                name="college_name_telugu"
                                value={profile.college_name_telugu}
                                onChange={handleChange}
                                error={errors.college_name_telugu}
                                maxLength={500}
                            />
                        </div>

                        <Field
                            label="University affiliation"
                            name="affiliation"
                            value={profile.affiliation}
                            onChange={handleChange}
                            error={errors.affiliation}
                            maxLength={1000}
                        />

                        <Field
                            label="NAAC accreditation"
                            name="accreditation"
                            value={profile.accreditation}
                            onChange={handleChange}
                            error={errors.accreditation}
                            maxLength={1000}
                        />

                        <Field
                            label="UGC recognition"
                            name="recognition"
                            value={profile.recognition}
                            onChange={handleChange}
                            error={errors.recognition}
                            maxLength={1000}
                        />

                        <Field
                            label="Government identification"
                            name="identification"
                            value={profile.identification}
                            onChange={handleChange}
                            error={errors.identification}
                            maxLength={1000}
                        />

                        <div className="md:col-span-2">
                            <Field
                                label="College address"
                                name="address"
                                value={profile.address}
                                onChange={handleChange}
                                error={errors.address}
                                maxLength={500}
                                multiline
                            />
                        </div>
                    </div>

                    {/* ACTIVE STATUS */}

                    <div className="mt-6 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div>
                            <p className="text-sm font-semibold text-slate-800">
                                College status
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                                Enable or disable the college profile.
                            </p>
                        </div>

                        <label className="relative inline-flex cursor-pointer items-center">
                            <input
                                type="checkbox"
                                checked={Boolean(profile.is_active)}
                                onChange={handleActiveChange}
                                className="peer sr-only"
                            />

                            <div className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-indigo-600 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
                        </label>
                    </div>
                </Section>

                {/* COLLEGE BRANDING */}

                <Section
                    title="College branding"
                    description="Upload your college and university logos. Images only."
                >
                    <div className="grid gap-6 md:grid-cols-2">
                        <ImageField
                            label="College logo"
                            name="college_logo"
                            file={files.college_logo}
                            existingImage={profile.college_logo}
                            onChange={handleImageChange}
                            onRemove={handleImageRemove}
                            error={errors.college_logo}
                            required
                        />

                        <ImageField
                            label="University logo"
                            name="university_logo"
                            file={files.university_logo}
                            existingImage={profile.university_logo}
                            onChange={handleImageChange}
                            onRemove={handleImageRemove}
                            error={errors.university_logo}
                            required
                        />
                    </div>
                </Section>

                {/* WEBSITE BANNERS */}

                <Section
                    title="Website banners"
                    description="Upload images or videos for your website slider. Up to seven banners."
                >
                    <div className="grid gap-5 md:grid-cols-2">
                        {BANNER_FIELDS.map((name, index) => (
                            <ImageField
                                key={name}
                                label={`Banner ${index + 1}`}
                                name={name}
                                file={files[name]}
                                existingImage={profile[name]}
                                onChange={handleImageChange}
                                onRemove={handleImageRemove}
                                error={errors[name]}
                                allowVideo
                            />
                        ))}
                    </div>
                </Section>

                {/* JSON PREVIEW */}

                {showJson && (
                    <Section
                        title="Profile JSON"
                        description="Current profile data. Selected media files are uploaded separately."
                    >
                        <pre className="max-h-[450px] overflow-auto rounded-xl bg-slate-950 p-5 text-xs leading-6 text-emerald-300">
                            {JSON.stringify(profile, null, 2)}
                        </pre>
                    </Section>
                )}

                {/* SAVE BUTTON */}

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={saving}
                        className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 hover:opacity-90 disabled:opacity-60"
                    >
                        {saving ? "Saving changes..." : "Save college profile"}
                    </button>
                </div>
            </form>

            {/* TOAST */}

            {toast && (
                <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-xl">
                    {toast}
                </div>
            )}
        </div>
    );
}
