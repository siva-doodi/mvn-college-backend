
"use client";

export default function MasterDataForm({
  title,
  fields,
  values,
  onChange,
  onSubmit,
  onCancel,
  saving,
  error,
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">
        {title}
      </h2>

      {fields.map((field) => (
        <div key={field.name}>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {field.label}
            {field.required && (
              <span className="text-red-500 ml-1">*</span>
            )}
          </label>

          {field.type === "select" ? (
            <select
              value={values[field.name] ?? ""}
              onChange={(e) =>
                onChange(field.name, e.target.value)
              }
              required={field.required}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white"
            >
              <option value="">Select {field.label}</option>

              {field.options?.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          ) : field.type === "textarea" ? (
            <textarea
              rows={3}
              value={values[field.name] ?? ""}
              onChange={(e) =>
                onChange(field.name, e.target.value)
              }
              required={field.required}
              placeholder={field.placeholder || ""}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
            />
          ) : (
            <input
              type={field.type || "text"}
              min={field.min}
              max={field.max}
              step={field.step}
              value={values[field.name] ?? ""}
              onChange={(e) =>
                onChange(field.name, e.target.value)
              }
              required={field.required}
              placeholder={field.placeholder || ""}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
            />
          )}
        </div>
      ))}

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      <div className="flex justify-end gap-3 pt-3">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 border rounded-lg text-sm"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 rounded-lg bg-blue-600 text-white text-sm disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}
