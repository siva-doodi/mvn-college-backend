import api from "@/lib/axios";

export const getCollegeContact = async () => {
    const response = await api.get("website/college-contact");

    return response.data?.data || null;
};

export const updateCollegeContact = async (formData) => {
    const response = await api.put(
        "/website/college-contact",
        formData
    );

    return response.data;
};