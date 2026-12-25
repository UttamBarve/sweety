import axios from "axios";

const TOKEN_KEY = "sweety_token";

export const getStoredToken = () => {
  return sessionStorage.getItem(TOKEN_KEY);
};

export const storeToken = (token) => {
  sessionStorage.setItem(TOKEN_KEY, token);
};

export const clearToken = () => {
  sessionStorage.removeItem(TOKEN_KEY);
};

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api",

  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,

  (error) => {
    const token = getStoredToken();

    const isAuthRequest = [
      "/auth/login",
      "/auth/register",
    ].includes(error.config?.url);

    const requestToken = error.config?.headers?.Authorization;

    if (
      error.response?.status === 401 &&
      !isAuthRequest &&
      token &&
      requestToken === `Bearer ${token}`
    ) {
      clearToken();

      window.dispatchEvent(
        new Event("sweety:unauthorized")
      );
    }

    return Promise.reject(error);
  }
);

export default api;