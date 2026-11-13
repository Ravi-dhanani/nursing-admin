"use client";

import { useState } from "react";

export type UserType = {
  objectId: string;
  a3_phone_number: string;
  a10_web_id: string | null;
};

export function LogoutFromDatabase() {
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<UserType | null>(null);
  const [error, setError] = useState("");

  const login = async (mobile: string) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/user-login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ mobile }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Login failed");
      }

      setUser(result.data);

      return {
        success: true,
        isNewUser: result.isNewUser,
        user: result.data,
        isWebIdEmpty:
          !result.data.a10_web_id || result.data.a10_web_id.trim() === "",
      };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong";

      setError(message);
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  return {
    login,
    user,
    loading,
    error,
  };
}
