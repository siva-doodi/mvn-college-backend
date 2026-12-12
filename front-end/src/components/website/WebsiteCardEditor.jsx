
"use client";

import { useParams, useSearchParams, usePathname } from "next/navigation";

import useWebsiteCardEditor from "@/hooks/website/useWebsiteCardEditor";

import {
  Card,
  TextField,
  AreaField,
  Switch,
  SectionLabel,
  EditorLayout,
} from "@/components/website/ui";

import ImageUploader from "@/components/website/ImageUploader";

const TABLE_MAP = {
  whychooseus: "why_choose_use",
  newsevent: "news_and_events",
  newsevents: "news_and_events",
  lifeatmvn: "life_at_mvn",
  facilities: "facilities",
  courses: "courses",
  alumni: "alumni",
  achievements: "achievements",
};

const PAGE_TITLES = {
  why_choose_use: "Why Choose Us",
  news_and_events: "News & Events",
  life_at_mvn: "Life at MVN",
  facilities: "Facilities",
  courses: "Courses",
  alumni: "Alumni",
  achievements: "Achievements",
};

export default function WebsiteCardEditor() {
  const params = useParams();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const slug = params.slug;
  const id = searchParams.get("id");

  // Automatically identify the current page.
  const pageName = pathname
    .split("/")
    .filter(Boolean)[0]
    ?.toLowerCase();

  const tableName =
    searchParams.get("tableName") || TABLE_MAP[pageName];

  const pageTitle = PAGE_TITLES[tableName] || "Website Content";

  const {
    form,
    errors,
    loading,
    saving,
    error,
    success,
    updateField,
    saveRecord,
  } = useWebsiteCardEditor(tableName, slug, id);

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <p className="text-sm text-slate-500">
          Loading content...
        </p>
      </div>
    );
  }

  if (!tableName) {
    return (
      <div className="m-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-600">
        Invalid website page.
      </div>
    );
  }

  if (error && !form.title && !form.slug) {
    return (
      <div className="m-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-600">
        {error}
      </div>
    );
  }

  return (
    <EditorLayout
      title={`Edit ${pageTitle}`}
      subtitle={`Editing: ${slug}`}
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

        {/* Basic Information */}
        <Card>
          <div className="space-y-5">
            <SectionLabel>Basic Information</SectionLabel>

            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Title"
                value={form.title}
                onChange={(value) => updateField("title", value)}
                error={errors.title}
                full
              />

              <TextField
                label="Subtitle"
                value={form.subtitle}
                onChange={(value) => updateField("subtitle", value)}
                error={errors.subtitle}
                full
              />

              <TextField
                label="Slug"
                value={form.slug}
                onChange={(value) => updateField("slug", value)}
                error={errors.slug}
                full
              />

              <TextField
                label="Short Text"
                value={form.text}
                onChange={(value) => updateField("text", value)}
                full
              />
            </div>
          </div>
        </Card>

        {/* Descriptions */}
        <Card>
          <div className="space-y-5">
            <SectionLabel>Description</SectionLabel>

            <AreaField
              label="Description 1"
              value={form.desc1}
              onChange={(value) => updateField("desc1", value)}
              rows={4}
            />

            <AreaField
              label="Description 2"
              value={form.desc2}
              onChange={(value) => updateField("desc2", value)}
              rows={4}
            />

            <AreaField
              label="Description 3"
              value={form.desc3}
              onChange={(value) => updateField("desc3", value)}
              rows={4}
            />
          </div>
        </Card>

        {/* Image */}
        <Card>
          <div className="space-y-5">
            <SectionLabel>Card Image</SectionLabel>

            <ImageUploader
              label="Upload Image (img1)"
              value={form.img1}
              onChange={(value) => updateField("img1", value)}
            />

            {errors.img1 && (
              <p className="text-sm text-red-500">
                {errors.img1}
              </p>
            )}
          </div>
        </Card>

        {/* Publishing */}
        <Card>
          <div className="space-y-4">
            <SectionLabel>Publishing</SectionLabel>

            <Switch
              label="Published"
              checked={form.status}
              onChange={(value) => updateField("status", value)}
            />
          </div>
        </Card>

        {saving && (
          <p className="text-sm text-slate-500">
            Saving changes...
          </p>
        )}
      </div>
    </EditorLayout>
  );
}
