import { http } from "./http";

export interface ClientOffer {
  id: number | string;
  title: string;
  description: string;
  code: string;
  discount: string;
  badge?: string;
  badgeColor?: "primary" | "secondary" | "success" | "warning";
  features?: string;
  expiresAt?: string;
  active?: boolean;
}

export const offerApi = {
  async getActiveOffers(): Promise<ClientOffer[]> {
    try {
      const res = await http.get("/api/v1/offers");
      const raw = res.data?.data ?? res.data;
      if (Array.isArray(raw)) return raw;
      if (Array.isArray(raw?.content)) return raw.content;
      return [];
    } catch (err) {
      console.warn("Attempting fallback /api/v1/portal/offers:", err);
      try {
        const fallbackRes = await http.get("/api/v1/portal/offers");
        const fallbackData = fallbackRes.data?.data ?? fallbackRes.data;
        if (Array.isArray(fallbackData)) return fallbackData;
        if (Array.isArray(fallbackData?.content)) return fallbackData.content;
        return [];
      } catch (fallbackErr) {
        console.error("Failed to load offers:", fallbackErr);
        return [];
      }
    }
  },
};
