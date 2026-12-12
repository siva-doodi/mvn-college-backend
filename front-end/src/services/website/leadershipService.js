
import api from "@/lib/axios";

const BASE_URL = "/website/leadership";

export const getLeadership = async () => {
    const response = await api.get(BASE_URL);
    return response.data;
};

export const saveLeadership = async (formData) => {
    const response = await api.put(BASE_URL, formData);
    return response.data;
};

export const deleteLeadership = async (id) => {
    const response = await api.delete(`${BASE_URL}/${id}`);
    return response.data;
};
