
import api from "@/lib/axios";

const BASE_URL = "/website/principal";

export const getPrincipal = async () => {
    const response = await api.get(BASE_URL);
    return response.data;
};

export const updatePrincipal = async (formData) => {
    const response = await api.put(BASE_URL, formData);
    return response.data;
};
