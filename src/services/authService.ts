import { useEffect, useState } from "react";
import { http } from "./http";

export const CLIENT_USER_UPDATED_EVENT = "webliix:client-user-updated";

export function useClientUser(): ClientUser | null {
  const [user, setUser] = useState<ClientUser | null>(() => authService.getCurrentUser());

  useEffect(() => {
    const sync = () => setUser(authService.getCurrentUser());
    window.addEventListener(CLIENT_USER_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CLIENT_USER_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return user;
}

export interface ClientUser {
  id?: number;
  firstName?: string;
  lastName?: string;
  email: string;
  name: string;
  phone?: string;
  jobTitle?: string;
  department?: string;
  bio?: string;
  timezone?: string;
  preferredCurrency?: string;
  roles?: string[];
}

export interface ClientSessionItem {
  id: number;
  sessionId: string;
  portal: string;
  deviceName: string;
  browser: string;
  os: string;
  ipAddress: string;
  location?: string;
  loginAt: string;
  lastActiveAt: string;
  current: boolean;
}

const isJwtExpired = (token: string): boolean => {
  try {
    const [, payload] = token.split(".");
    if (!payload) return true;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=")));
    if (typeof json.exp !== "number") return false;
    return json.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

export interface ClientLoginActivityItem {
  id: number;
  accountName: string;
  action: string;
  status: string;
  ipAddress?: string;
  browser?: string;
  device?: string;
  timestamp: string;
}

export const authService = {
  async login(email: string, password: string): Promise<{ token: string; user: ClientUser }> {
    const res = await http.post("/api/v1/auth/login", { email, password, portal: "CLIENT" });
    const token = res.data?.data?.accessToken || res.data?.accessToken || res.data?.token;
    const userRes = res.data?.data?.user || res.data?.user || { email, name: email.split("@")[0], roles: ["ROLE_CLIENT"] };
    const user: ClientUser = {
      ...userRes,
      name: (userRes.firstName ? `${userRes.firstName} ${userRes.lastName || ""}` : userRes.email.split("@")[0]).trim(),
    };

    if (token) {
      localStorage.setItem("client_token", token);
      localStorage.setItem("client_user", JSON.stringify(user));
      window.dispatchEvent(new Event(CLIENT_USER_UPDATED_EVENT));
    }

    return { token, user };
  },

  async getProfile(): Promise<ClientUser | null> {
    try {
      const res = await http.get("/api/v1/auth/me");
      const data = res.data?.data;
      if (data) {
        const user: ClientUser = {
          ...data,
          name: (data.firstName ? `${data.firstName} ${data.lastName || ""}` : data.email.split("@")[0]).trim(),
        };
        localStorage.setItem("client_user", JSON.stringify(user));
        window.dispatchEvent(new Event(CLIENT_USER_UPDATED_EVENT));
        return user;
      }
    } catch {
      // Return cached user if offline
    }
    return this.getCurrentUser();
  },

  async updateProfile(payload: Partial<ClientUser>): Promise<ClientUser | null> {
    try {
      const res = await http.put("/api/v1/auth/profile", payload);
      const data = res.data?.data;
      if (data) {
        const user: ClientUser = {
          ...data,
          name: (data.firstName ? `${data.firstName} ${data.lastName || ""}` : data.email.split("@")[0]).trim(),
        };
        localStorage.setItem("client_user", JSON.stringify(user));
        window.dispatchEvent(new Event(CLIENT_USER_UPDATED_EVENT));
        return user;
      }
    } catch (err) {
      console.error("Profile update failed:", err);
    }
    return null;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<boolean> {
    try {
      await http.put("/api/v1/auth/change-password", { currentPassword, newPassword });
      return true;
    } catch {
      return false;
    }
  },

  async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
    const res = await http.post("/api/v1/auth/forgot-password", {
      email,
      portal: "CLIENT",
      resetBaseUrl: `${window.location.origin}/login`,
    });
    return {
      success: res.data?.success ?? true,
      message: res.data?.message || res.data?.data || "Verification code sent to your email address.",
    };
  },

  async verifyResetOtp(email: string, otp: string): Promise<{ success: boolean; resetToken: string; message: string }> {
    const res = await http.post("/api/v1/auth/verify-reset-otp", { email, otp });
    const data = res.data?.data || res.data;
    return {
      success: true,
      resetToken: data.resetToken,
      message: res.data?.message || data.message || "OTP verified successfully.",
    };
  },

  async resetPassword(email: string, resetToken: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const res = await http.post("/api/v1/auth/reset-password", { email, resetToken, newPassword });
    return {
      success: res.data?.success ?? true,
      message: res.data?.message || "Password reset successfully! You can now log in.",
    };
  },

  getCurrentUser(): ClientUser | null {
    const stored = localStorage.getItem("client_user");
    if (!stored) return null;
    try {
      return JSON.parse(stored);
    } catch {
      return null;
    }
  },

  logout(): void {
    http.post("/api/v1/auth/logout").catch(() => {});
    localStorage.removeItem("client_token");
    localStorage.removeItem("client_user");
    window.dispatchEvent(new Event(CLIENT_USER_UPDATED_EVENT));
  },

  isAuthenticated(): boolean {
    const token = localStorage.getItem("client_token");
    if (!token) return false;
    if (isJwtExpired(token)) {
      localStorage.removeItem("client_token");
      localStorage.removeItem("client_user");
      window.dispatchEvent(new Event(CLIENT_USER_UPDATED_EVENT));
      return false;
    }
    return true;
  },

  async getActiveSessions(): Promise<ClientSessionItem[]> {
    const res = await http.get("/api/v1/auth/sessions");
    return res.data?.data ?? [];
  },

  async revokeSession(sessionRowId: number): Promise<void> {
    await http.delete(`/api/v1/auth/sessions/${sessionRowId}`);
  },

  async revokeOtherSessions(): Promise<number> {
    const res = await http.delete("/api/v1/auth/sessions/others");
    return res.data?.data ?? 0;
  },

  async getLoginActivity(): Promise<ClientLoginActivityItem[]> {
    const res = await http.get("/api/v1/auth/login-activity");
    return res.data?.data ?? [];
  },
};
