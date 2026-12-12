
"use client";

import { useEffect, useState } from "react";

export default function ImageUploader({ value, onChange, label = "Upload Image" }) {
  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (value instanceof File) {
      const url = URL.createObjectURL(value);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }

    setPreview(value || "");
  }, [value]);

  return (
    <div className="space-y-3">
      <label className="block text-sm font-semibold text-slate-700">{label}</label>

      <label className="flex min-h-40 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 hover:border-indigo-400">
        {preview ? (
          <img src={preview} alt="Image preview" className="max-h-40 rounded-lg object-contain" />
        ) : (
          <span className="text-sm text-slate-500">Click here to upload an image</span>
        )}

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => onChange(e.target.files?.[0] || null)}
        />
      </label>
    </div>
  );
}
