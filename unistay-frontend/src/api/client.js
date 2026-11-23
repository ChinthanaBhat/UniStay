import axios from "axios";

// withCredentials makes the browser send the httpOnly login cookie to the API.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
});

export function errorMessage(err) {
  return err.response?.data?.message || "Something went wrong. Please try again.";
}

export default api;