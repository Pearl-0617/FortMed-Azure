// All calls to the Spring Boot API. The signed-in user's login is kept in sessionStorage.
const BASE = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
let auth = sessionStorage.getItem("auth");

async function req(path, { method = "GET", body, isLogin = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) headers.Authorization = "Basic " + auth;
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new Error("Can not reach the server. Check that the backend is running.");
  }
  if (!res.ok) {
    let message = res.statusText;
    try { message = (await res.json()).message || message; } catch { /* no JSON body */ }
    if (res.status === 401 && auth && !isLogin) { logout(); window.location.reload(); }
    if (res.status === 403) message = "You do not have access to this.";
    throw new Error(message);
  }
  return res.status === 204 ? null : res.json().catch(() => null);
}

export const get = (p) => req(p);
export const post = (p, b) => req(p, { method: "POST", body: b ?? {} });
export const put = (p, b) => req(p, { method: "PUT", body: b ?? {} });
export const del = (p) => req(p, { method: "DELETE" });

export async function login(username, password) {
  auth = btoa(unescape(encodeURIComponent(username + ":" + password)));
  try {
    const me = await req("/auth/me", { isLogin: true });
    sessionStorage.setItem("auth", auth);
    return me;
  } catch (e) {
    auth = null;
    sessionStorage.removeItem("auth");
    throw e;
  }
}
export function logout() { auth = null; sessionStorage.removeItem("auth"); }
export const hasLogin = () => !!auth;
