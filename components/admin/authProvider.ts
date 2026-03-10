import type { AuthProvider } from "react-admin";

const AUTH_TOKEN_KEY = "admin_jwt";

const authProvider: AuthProvider = {
  async login({ username, password }: { username: string; password: string }) {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Login failed");
    if (data.user?.role !== "ADMIN") throw new Error("Admin access required");
    localStorage.setItem(AUTH_TOKEN_KEY, data.token);
    localStorage.setItem("admin_user", JSON.stringify(data.user));
  },

  async logout() {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem("admin_user");
  },

  async checkAuth() {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) throw new Error("Not authenticated");
  },

  async checkError({ status }: { status: number }) {
    if (status === 401 || status === 403) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      throw new Error("Session expired");
    }
  },

  async getIdentity() {
    const raw = localStorage.getItem("admin_user");
    if (!raw) throw new Error("No identity");
    const user = JSON.parse(raw);
    return { id: user.id, fullName: user.name ?? user.email, avatar: undefined };
  },

  async getPermissions() {
    const raw = localStorage.getItem("admin_user");
    if (!raw) return "CUSTOMER";
    return JSON.parse(raw).role ?? "CUSTOMER";
  }
};

export default authProvider;
