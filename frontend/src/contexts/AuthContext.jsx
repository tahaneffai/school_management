import { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

const ACCESS_MAP = {
  admin:     { students: true, grades: true, absences: true, reports: true, classes: true, dashboard: true, users: true },
  teacher:   { students: true, grades: true, absences: true, reports: false, classes: false, dashboard: true, users: false },
  secretary: { students: true, grades: false, absences: true, reports: true, classes: true, dashboard: true, users: false },
};

const EDIT_MAP = {
  admin:     { students: true, grades: true, absences: true },
  teacher:   { students: false, grades: true, absences: true },
  secretary: { students: true, grades: false, absences: false },
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const restoreSession = useCallback(async () => {
    const token = localStorage.getItem("access_token");
    if (!token) { setLoading(false); return; }
    try {
      const { data } = await api.get("auth/me/");
      setUser(data);
    } catch {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { restoreSession(); }, [restoreSession]);

  const login = async (username, password) => {
    const { data } = await api.post("auth/login/", { username, password });
    localStorage.setItem("access_token", data.access);
    localStorage.setItem("refresh_token", data.refresh);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      const refresh = localStorage.getItem("refresh_token");
      await api.post("auth/logout/", { refresh });
    } catch { /* token may already be invalid */ }
    finally {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      setUser(null);
    }
  };

  const role = user?.role ?? null;
  const isAuthenticated = () => !!user;
  const isAdmin = () => role === "admin";
  const isTeacher = () => role === "teacher";
  const isSecretary = () => role === "secretary";
  const canAccess = (page) => ACCESS_MAP[role]?.[page] ?? false;
  const canEdit = (module) => EDIT_MAP[role]?.[module] ?? false;

  return (
    <AuthContext.Provider
      value={{ user, role, login, logout, loading, isAuthenticated, isAdmin, isTeacher, isSecretary, canAccess, canEdit }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
