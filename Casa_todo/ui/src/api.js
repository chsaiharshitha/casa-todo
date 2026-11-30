import axios from "axios";
import { getToken, setAuth } from "./auth";

var api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL
});

api.interceptors.request.use(function (config) {
  var token = getToken();
  if (token) {
    config.headers.Authorization = "Bearer " + token;
  }
  return config;
});

export async function loginWithGoogleIdToken(idToken) {
  var res = await api.post("/auth/google", { id_token: idToken });
  setAuth(res.data.token, res.data.user);
  return res.data;
}

export async function fetchMe() {
  var res = await api.get("/me");
  return res.data;
}

export async function fetchTodos() {
  var res = await api.get("/todos");
  return res.data;
}

export async function fetchTodayTodos() {
  var res = await api.get("/todos/today");
  return res.data;
}

export async function updatePersonalization(optIn) {
  var res = await api.put("/me/personalization", {
    personalization_opt_in: optIn
  });
  return res.data;
}

export async function createTodo(payload) {
  var res = await api.post("/todos", payload);
  return res.data;
}

export async function updateTodo(id, payload) {
  var res = await api.put("/todos/" + id, payload);
  return res.data;
}

export async function fetchUpcomingTodos(onDate) {
  var res = await api.get("/todos/upcoming", {
    params: { on: onDate }
  });
  return res.data;
}

export async function deleteTodo(id) {
  var res = await api.delete("/todos/" + id);
  return res.data;
}