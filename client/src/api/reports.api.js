import api from "./axios.js";

export const getReport = async (
  type,
  date,
  { signal } = {}
) => {
  const response = await api.get(
    `/reports/${type}`,
    {
      params: { date },
      signal,
    }
  );

  return response.data.data;
};