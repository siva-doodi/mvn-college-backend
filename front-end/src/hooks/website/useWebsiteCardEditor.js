import { useCallback, useEffect, useState } from "react";

import {
  getWebsiteCards,
  updateWebsiteCard,
} from "@/services/website/websiteCardsService";

import { validateWebsiteCard } from "@/utils/websiteCardsValidation";

const EMPTY_FORM = {
  title: "",
  subtitle: "",
  text: "",
  slug: "",
  desc1: "",
  desc2: "",
  desc3: "",
  img1: "",
  status: true,
};

const mapRecordToForm = (record) => ({
  title: record.title || "",
  subtitle: record.subtitle || "",
  text: record.text || "",
  slug: record.slug || "",
  desc1: record.desc1 || "",
  desc2: record.desc2 || "",
  desc3: record.desc3 || "",
  img1: record.img1 || "",
  status: Boolean(record.status),
});

export default function useWebsiteCardEditor(tableName, slug, id) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [recordId, setRecordId] = useState(id || "");

  const fetchRecord = useCallback(async () => {
    if (!tableName || !slug) {
      setError("Invalid page or slug");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await getWebsiteCards(tableName, {
        search: slug,
        page: 1,
        limit: 100,
      });

      const records = Array.isArray(response?.data)
        ? response.data
        : [];

      const record = records.find(
        (item) =>
          item.slug === slug &&
          (!id || String(item.id) === String(id))
      );

      if (!record) {
        setError("Website card not found");
        return;
      }

      setRecordId(record.id);
      setForm(mapRecordToForm(record));
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load website content"
      );
    } finally {
      setLoading(false);
    }
  }, [tableName, slug, id]);

  useEffect(() => {
    fetchRecord();
  }, [fetchRecord]);

  const updateField = (name, value) => {
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));

    setError("");
    setSuccess("");
  };

  const saveRecord = async () => {
    const validationErrors = validateWebsiteCard(form);

    setErrors(validationErrors);
    setError("");
    setSuccess("");

    if (Object.keys(validationErrors).length > 0) {
      return false;
    }

    if (!recordId || !tableName) {
      setError("Record information is missing");
      return false;
    }

    try {
      setSaving(true);

      const payload = new FormData();

      payload.append("title", form.title.trim());
      payload.append("subtitle", form.subtitle || "");
      payload.append("text", form.text || "");
      payload.append("slug", form.slug.trim());
      payload.append("desc1", form.desc1 || "");
      payload.append("desc2", form.desc2 || "");
      payload.append("desc3", form.desc3 || "");
      payload.append("status", String(Boolean(form.status)));

      if (form.img1 instanceof File) {
        payload.append("img1", form.img1);
      }

      const response = await updateWebsiteCard(
        tableName,
        recordId,
        payload
      );

      if (!response?.success) {
        throw new Error(response?.message || "Update failed");
      }

      if (response.data) {
        setForm(mapRecordToForm(response.data));
      }

      setErrors({});
      setSuccess("Website card updated successfully");

      return true;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to update website card"
      );

      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    form,
    errors,
    loading,
    saving,
    error,
    success,
    updateField,
    saveRecord,
    refetch: fetchRecord,
  };
}