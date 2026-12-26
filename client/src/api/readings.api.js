import api from "./axios.js";

export const getReadings = async (
  filters = {},
  { signal } = {}
) => {
  const response = await api.get("/readings", {
    params: filters,
    signal,
  });

  return response.data.data;
};

export const getPaginatedReadings = async (
  filters = {},
  { signal } = {}
) => {
  const response = await api.get("/readings", {
    params: filters,
    signal,
  });

  return response.data;
};

export const getReadingById = async (id) => {
  const response = await api.get(`/readings/${id}`);
  return response.data.data;
};

export const createReading = async (data) => {
  const response = await api.post("/readings", data);
  return response.data.data;
};

export const updateReading = async (id, data) => {
  const response = await api.put(
    `/readings/${id}`,
    data
  );

  return response.data.data;
};

export const deleteReading = async (id) => {
  await api.delete(`/readings/${id}`);
};