import axios from "axios";

const API_URL = "http://127.0.0.1:8000/api/auth/login/";

export const login = async (username, password) => {
  const response = await axios.post(`${API_URL}auth/login/`, {
    username,
    password,
  });
  if (response.data.access) {
    // Stocker le token dans localStorage
    localStorage.setItem("access_token", response.data.access);
    localStorage.setItem("refresh_token", response.data.refresh);
    localStorage.setItem("user", JSON.stringify(response.data.user));
  }
  return response.data;
};

export const logout = () => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("user");
};

export const getCurrentUser = () => {
  return JSON.parse(localStorage.getItem("user"));
};
