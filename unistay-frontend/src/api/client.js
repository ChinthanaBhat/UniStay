import axios from "axios";

// withCredentials makes the browser send the httpOnly login cookie to the API.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
  timeout: 15000,
});

export function errorMessage(err) {
  if (err?.code === "ECONNABORTED") {
    return "Connection timed out on a slow network. Please try again.";
  }
  if (!err?.response) {
    return "Network unavailable or server is waking up. Please try again shortly.";
  }
  return err.response?.data?.message || "Something went wrong. Please try again.";
}

export default api;
