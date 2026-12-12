
"use client";

import { useCallback, useEffect, useState } from "react";

export default function useMasterCrud({
  fetchData,
  createData,
  updateData,
  updateStatus,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetchData({ status: "all" });

      if (!response.success) {
        throw new Error(response.message || "Failed to load data");
      }

      // Supports either a direct array or a named data property.
      const result = response.data;
      const list = Array.isArray(result)
        ? result
        : Object.values(result || {}).find(Array.isArray);

      setItems(list || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load records"
      );
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const create = async (payload) => {
    try {
      setSaving(true);
      setError("");
      const response = await createData(payload);

      if (response.success === false) {
        throw new Error(response.message || "Create failed");
      }

      await refresh();
      return response;
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to save record"
      );
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const update = async (id, payload) => {
    try {
      setSaving(true);
      setError("");
      const response = await updateData(id, payload);

      if (response.success === false) {
        throw new Error(response.message || "Update failed");
      }

      await refresh();
      return response;
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to update record"
      );
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (id, is_active) => {
    try {
      setSaving(true);
      setError("");
      const response = await updateStatus(id, is_active);

      if (response.success === false) {
        throw new Error(response.message || "Status update failed");
      }

      await refresh();
      return response;
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to update status"
      );
      throw err;
    } finally {
      setSaving(false);
    }
  };

  return {
    items,
    loading,
    saving,
    error,
    refresh,
    create,
    update,
    changeStatus,
  };
}
