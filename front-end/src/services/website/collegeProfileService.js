
import api from "@/lib/axios";

const BASE_URL = "/college-profile";

export const getCollegeProfile = async () => {
  const response = await api.get(BASE_URL);
  return response.data;
};

export const updateCollegeProfile = async (id, formData) => {
  const response = await api.put(
    `${BASE_URL}/${id}`,
    formData
  );

  return response.data;
};
