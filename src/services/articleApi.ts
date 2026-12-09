import { http } from "./http";

export interface ClientArticle {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  content?: string;
  coverImage?: string;
  category?: string;
  readTimeMinutes?: number;
  publishedAt?: string;
  createdAt: string;
  authorName?: string;
  featured?: boolean;
}

export function getExternalArticleUrl(slug?: string): string {
  const base = "https://webliix.com";
  return slug ? `${base}/blog/${slug}` : `${base}/blog`;
}

function normalizeArticle(raw: any): ClientArticle {
  return {
    ...raw,
    excerpt: raw.excerpt || raw.summary || "",
    coverImage: raw.coverImage || raw.coverImageUrl || undefined,
    readTimeMinutes: raw.readTimeMinutes ?? raw.readingTimeMinutes ?? undefined,
  };
}

export const articleApi = {
  async getPublishedArticles(): Promise<ClientArticle[]> {
    try {
      const res = await http.get("/api/v1/public/blogs");
      const data = res.data?.data;
      const list = Array.isArray(data) ? data : Array.isArray(data?.content) ? data.content : [];
      return list.map(normalizeArticle);
    } catch {
      return [];
    }
  },

  async getFeaturedArticles(): Promise<ClientArticle[]> {
    try {
      const res = await http.get("/api/v1/public/blogs/featured");
      const data = res.data?.data;
      return Array.isArray(data) ? data.map(normalizeArticle) : [];
    } catch {
      return [];
    }
  },

  async getArticleBySlug(slug: string): Promise<ClientArticle | null> {
    try {
      const res = await http.get(`/api/v1/public/blogs/${slug}`);
      return res.data?.data ? normalizeArticle(res.data.data) : null;
    } catch {
      return null;
    }
  },

  async subscribeNewsletter(email: string, name?: string): Promise<boolean> {
    try {
      await http.post("/api/v1/public/newsletter/subscribe", { email, name });
      return true;
    } catch {
      return false;
    }
  },
};
