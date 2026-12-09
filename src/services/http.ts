import axios from "axios";

// Default to backend server; can be customized via VITE_API_BASE_URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://webliix-crm-backend.onrender.com";

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    "X-Portal": "CLIENT",
  },
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem("client_token");
  config.headers = config.headers ?? ({} as any);
  config.headers["X-Portal"] = "CLIENT";
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || "";
      if (!url.includes("/login") && !url.includes("/register") && !url.includes("/forgot-password")) {
        localStorage.removeItem("client_token");
        localStorage.removeItem("client_user");
        if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
          window.location.replace("/login");
        }
      }
    }
    return Promise.reject(error);
  }
);
