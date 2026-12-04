import axios from "axios";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8038/api";

const api = axios.create({ baseURL: API_URL });

// The store is injected from main.jsx to avoid a circular import.
let store;
export const injectStore = (s) => {
  store = s;
};

api.interceptors.request.use((config) => {
  const token = store?.getState().user.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && store?.getState().user.token) {
      store.dispatch({ type: "user/signOut" });
    }
    return Promise.reject(error);
  }
);

/** Human readable message from an axios error. */
export const errorMessage = (err, fallback = "خطایی رخ داد. دوباره تلاش کنید.") => {
  if (!err.response) return "ارتباط با سرور برقرار نشد.";
  const data = err.response.data || {};
  if (data.errors?.length) return `${data.message} (${data.errors.map((e) => e.field).join("، ")})`;
  return data.message || fallback;
};

export default api;
