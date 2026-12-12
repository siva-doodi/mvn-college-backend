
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
import useAboutUs from "@/hooks/website/useAboutUs";
import { validateAboutUs } from "@/utils/aboutUsValidation";
import { getImageUrl } from "@/utils/imageUrl";

const BLANK = {
  section_label: "ABOUT US",
  title: "",
  subtitle: "",
  image: "",
  image_title: "",
  image_location: "",
  desc1: "",
  desc2: "",
  desc3: "",
  stat1_value: "",
  stat1_label: "",
  stat2_value: "",
  stat2_label: "",
  stat3_value: "",
  stat3_label: "",
  status: 1,
};

export default function AboutUs({ notify = () => { } }) {
  const R = useRecords([BLANK], BLANK);

  const {
    loading,
    saving,
    fetchAboutUs,
    saveAboutUs,
  } = useAboutUs();

  const r = R.rec;

  const [errors, setErrors] = useState({});

  // Fetch existing About Us content
  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      try {
        const data = await fetchAboutUs();

        if (!mounted) return;

        R.setList([
          {
            ...BLANK,
            ...(data || {}),
          },
        ]);

        R.select(0);
      } catch (error) {
        if (mounted) {
          notify(error.message || "Unable to load About Us content");
        }
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, []);

  // Update field and clear its validation error
  const handlePatch = (field, value) => {
    R.patch(field, value);

    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  };

  // Common input field
  const f = (key, label, full = false) => (
    <div
      key={key}
      className={full ? "md:col-span-2" : ""}
    >
      <TextField
        label={label}
        value={r[key] || ""}
        onChange={(value) => handlePatch(key, value)}
        error={errors[key]}
      />
    </div>
  );

  // Common textarea field
  const descriptionField = (key, label) => (
    <div key={key} className="md:col-span-2">
      <AreaField
        label={label}
        value={r[key] || ""}
        onChange={(value) => handlePatch(key, value)}
        error={errors[key]}
      />
    </div>
  );

  // Save About Us content

  const save = async () => {
    const validationErrors = validateAboutUs(r);

    setErrors(validationErrors);

    // Stop submission if any field has an error
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    try {
      const savedData = await saveAboutUs(r);

      if (savedData) {
        R.setList([
          {
            ...BLANK,
            ...savedData,
          },
        ]);
      }

      setErrors({});
      notify("About Us content saved successfully");
    } catch (error) {
      notify(error.message || "Failed to save About Us content");
    }
  };


  // Keep File objects for local preview.
  // Convert only existing server image paths to absolute URLs.
  const imageValue =
    typeof File !== "undefined" && r.image instanceof File
      ? r.image
      : getImageUrl(r.image);

  return (
    <div className="space-y-6">
      <EditorLayout
        title="About Us"
        subtitle="Manage college introduction and highlights"
        onSave={save}
      >
        {loading ? (
          <Card>
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center gap-3 text-sm text-slate-500">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                Loading About Us content...
              </div>
            </div>
          </Card>
        ) : (
          <>
            {/* SECTION INFORMATION */}
            <Card>
              <div className="grid gap-5 md:grid-cols-2">
                <div className="md:col-span-2">
                  <SectionLabel>
                    Section Information
                  </SectionLabel>
                </div>

                {f("section_label", "Section Label")}

                {f("title", "College Title", true)}

                {f("subtitle", "Subtitle", true)}

                {descriptionField(
                  "desc1",
                  "Description 1"
                )}

                {descriptionField(
                  "desc2",
                  "Description 2"
                )}

                {descriptionField(
                  "desc3",
                  "Description 3"
                )}

                {/* IMAGE UPLOAD */}
                <div className="space-y-2 md:col-span-2">
                  <div
                    className={
                      errors.image
                        ? "rounded-xl border border-red-500 p-2"
                        : ""
                    }
                  >
                    <ImageUploader
                      label="About Us Image"
                      value={imageValue}
                      onChange={(value) =>
                        handlePatch("image", value)
                      }
                    />
                  </div>

                  {errors.image && (
                    <p className="text-xs font-medium text-red-600">
                      {errors.image}
                    </p>
                  )}

                  <p className="text-xs text-slate-500">
                    JPG, PNG, WEBP or GIF. Maximum size 5 MB.
                  </p>
                </div>

                {f("image_title", "Image Title")}

                {f("image_location", "Image Location")}
              </div>
            </Card>

            {/* COLLEGE STATISTICS */}
            <Card>
              <SectionLabel>
                College Statistics
              </SectionLabel>

              <div className="mt-5 grid gap-5 md:grid-cols-3">
                {f("stat1_value", "Statistic 1 Value")}

                {f("stat1_label", "Statistic 1 Label")}

                {f("stat2_value", "Statistic 2 Value")}

                {f("stat2_label", "Statistic 2 Label")}

                {f("stat3_value", "Statistic 3 Value")}

                {f("stat3_label", "Statistic 3 Label")}
              </div>
            </Card>

            {saving && (
              <p className="text-sm font-medium text-indigo-600">
                Saving About Us content...
              </p>
            )}
          </>
        )}
      </EditorLayout>
    </div>
  );
}
