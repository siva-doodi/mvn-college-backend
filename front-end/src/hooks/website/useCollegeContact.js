"use client";

import { useCallback, useEffect, useState } from "react";

import {
    getCollegeContact,
    updateCollegeContact,
} from "@/services/website/collegeContactService";

const EMPTY_FORM = {
    college_name: "",
    address: "",
    city: "",
    district: "",
    state: "",
    pincode: "",
    email: "",
    email2: "",
    email3: "",
    phone: "",
    phone2: "",
    alternate_phone: "",
};

const validateForm = (form) => {
    const errors = {};

    if (!form.college_name.trim()) {
        errors.college_name = "College name is required";
    }

    if (!form.address.trim()) {
        errors.address = "Address is required";
    }

    ["email", "email2", "email3"].forEach((field) => {
        const value = form[field]?.trim();

        if (
            value &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        ) {
            errors[field] = "Enter a valid email address";
        }
    });

    ["phone", "phone2", "alternate_phone"].forEach((field) => {
        const value = form[field]?.trim();

        if (value && !/^[+]?[\d\s()-]{7,20}$/.test(value)) {
            errors[field] = "Enter a valid phone number";
        }
    });

    if (
        form.pincode &&
        !/^[0-9]{6}$/.test(form.pincode.trim())
    ) {
        errors.pincode = "Pincode must contain exactly 6 digits";
    }

    return errors;
};

export default function useCollegeContact() {
    const [form, setForm] = useState(EMPTY_FORM);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchCollegeContact = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getCollegeContact();

            if (data) {
                setForm({
                    ...EMPTY_FORM,
                    ...data,
                });
            }
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                "Unable to load college contact details"
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCollegeContact();
    }, [fetchCollegeContact]);

    const handleChange = (name, value) => {
        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));

        setErrors((prev) => ({
            ...prev,
            [name]: "",
        }));

        setSuccess("");
        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const validationErrors = validateForm(form);

        setErrors(validationErrors);
        setSuccess("");
        setError("");

        if (Object.keys(validationErrors).length > 0) {
            return;
        }

        try {
            setSaving(true);

            const response = await updateCollegeContact(form);

            setSuccess(
                response.message ||
                "College contact updated successfully"
            );
        } catch (err) {
            console.error(err);

            setError(
                err.response?.data?.message ||
                "Unable to update college contact"
            );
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
        handleChange,
        handleSubmit,
        fetchCollegeContact,
    };
}