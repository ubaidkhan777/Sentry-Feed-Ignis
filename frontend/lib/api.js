const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

function getToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("sentryfeed_token");
}

async function request(path, { method = "GET", body, auth = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = data?.error?.formErrors?.join(", ") || data?.error || "Request failed";
    throw new Error(typeof message === "string" ? message : JSON.stringify(message));
  }
  return data;
}

export const api = {
  register: (payload) => request("/auth/register", { method: "POST", body: payload }),
  login: (payload) => request("/auth/login", { method: "POST", body: payload }),
  firebaseLogin: (payload) => request("/auth/firebase-login", { method: "POST", body: payload }),

  listUsers: () => request("/users", { auth: true }),
  getProfile: (username) => request(`/users/${username}`, { auth: true }),
  updateProfile: (payload) => request("/users/me", { method: "PATCH", body: payload, auth: true }),
  followUser: (username) => request(`/users/${username}/follow`, { method: "POST", auth: true }),
  unfollowUser: (username) => request(`/users/${username}/follow`, { method: "DELETE", auth: true }),
  listFollowers: (username) => request(`/users/${username}/followers`, { auth: true }),
  listFollowing: (username) => request(`/users/${username}/following`, { auth: true }),

  listNotifications: () => request("/notifications", { auth: true }),
  markNotificationsRead: () => request("/notifications/read-all", { method: "POST", auth: true }),

  listStories: () => request("/stories", { auth: true }),
  createStory: (payload) => request("/stories", { method: "POST", body: payload, auth: true }),
  viewStory: (id) => request(`/stories/${id}/view`, { method: "POST", auth: true }),

  listConversations: () => request("/messages/conversations", { auth: true }),
  getThread: (username) => request(`/messages/${username}`, { auth: true }),
  sendMessage: (username, body) => request(`/messages/${username}`, { method: "POST", body: { body }, auth: true }),

  listPosts: ({ sort = "trending", mediaType } = {}) => {
    const params = new URLSearchParams();
    if (sort) params.set("sort", sort);
    if (mediaType) params.set("mediaType", mediaType);
    return request(`/posts?${params.toString()}`, { auth: true });
  },
  getPost: (id) => request(`/posts/${id}`, { auth: true }),
  createPost: (payload) => request("/posts", { method: "POST", body: payload, auth: true }),

  createComment: (payload) => request("/comments", { method: "POST", body: payload, auth: true }),

  vote: (payload) => request("/votes", { method: "POST", body: payload, auth: true }),
  removeVote: (payload) => request("/votes", { method: "DELETE", body: payload, auth: true }),

  moderationQueue: () => request("/moderation/queue", { auth: true }),
  moderationMetrics: () => request("/moderation/metrics", { auth: true }),
  decidePost: (id, decision) =>
    request(`/moderation/posts/${id}/decision`, { method: "POST", body: { decision }, auth: true }),
  decideComment: (id, decision) =>
    request(`/moderation/comments/${id}/decision`, { method: "POST", body: { decision }, auth: true }),

  async uploadImage(file) {
    const form = new FormData();
    form.append("image", file);
    const token = getToken();
    const res = await fetch(`${API_URL}/uploads`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error || "Image upload failed");
    return data; // { url }
  },
};

// Uploaded images are served by the platform service; resolve a relative
// "/uploads/xyz.jpg" path returned by the API into an absolute URL the
// <img> tag can actually load.
export function resolveImageUrl(url) {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  return `${API_URL}${url}`;
}

export { getToken, API_URL };
