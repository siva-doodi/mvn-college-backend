
import api from "@/lib/axios";

const BASE_URL = "/website/about-us";

export const getAboutUs = async () => {
    const response = await api.get(BASE_URL);
    return response.data;
};

export const updateAboutUs = async (formData) => {
    const response = await api.put(BASE_URL, formData);
    return response.data;
};
