
import api from "@/lib/axios";

const BASE_URL = "/website/cards";

export const getWebsiteCards = async (tableName, params = {}) => {
    const response = await api.get(`${BASE_URL}/${tableName}`, {
        params,
    });

    return response.data;
};

export const updateWebsiteCard = async (tableName, id, formData) => {
  const response = await api.put(
    `${BASE_URL}/${tableName}/${id}`,
    formData
  );

  return response.data;
};