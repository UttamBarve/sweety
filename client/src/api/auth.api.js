import api from "./axios.js";

export const registerUser = async (credentials) => {
  const response = await api.post(
    "/auth/register",
    credentials
  );

  return response.data.data.user;
};

export const loginUser = async (credentials) => {
  const response = await api.post(
    "/auth/login",
    credentials
  );

  return response.data.data;
};

export const getCurrentUser = async () => {
  const response = await api.get("/auth/me");

  return response.data.data.user;
};