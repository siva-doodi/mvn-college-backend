
import api from "@/lib/axios";

const BASE_URL = "/website/organizations";

// GET all organizations
export const getOrganizations = async () => {
    const response = await api.get(BASE_URL);
    return response.data;
};

// GET organization details by slug
export const getOrganizationDetails = async (slug) => {
    const response = await api.get(
        `${BASE_URL}/${encodeURIComponent(slug)}`
    );

    return response.data;
};

// UPDATE organization details by slug
export const updateOrganizationDetails = async (slug, payload) => {
    const response = await api.put(
        `${BASE_URL}/${encodeURIComponent(slug)}`,
        payload
    );

    return response.data;
};
