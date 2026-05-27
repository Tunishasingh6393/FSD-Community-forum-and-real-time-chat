/**
 * HTTP REST API Client
 * Coordinates JWT Bearer headers signature for authentications and content actions.
 */

const getHeaders = (token?: string) => {
  const headers = { 'Content-Type': 'application/json' } as any;
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const apiService = {
  // Auth REST Endpoints
  async register(body: any) {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    return data;
  },

  async login(body: any) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    return data;
  },

  async getMe(token: string) {
    const res = await fetch('/api/auth/me', {
      headers: getHeaders(token)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  },

  // Posts Forum endpoints
  async getPosts(token: string, filters: { categoryId?: string; tag?: string; search?: string } = {}) {
    const query = new URLSearchParams() as any;
    if (filters.categoryId) query.append('categoryId', filters.categoryId);
    if (filters.tag) query.append('tag', filters.tag);
    if (filters.search) query.append('search', filters.search);

    const res = await fetch(`/api/posts?${query.toString()}`, {
      headers: getHeaders(token)
    });
    if (!res.ok) throw new Error('Failed to load posts');
    return res.json();
  },

  async createPost(token: string, body: { title: string; contentMd: string; categoryId: string; tags?: string[] }) {
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to publish post');
    return data;
  },

  async deletePost(token: string, postId: string) {
    const res = await fetch(`/api/posts/${postId}`, {
      method: 'DELETE',
      headers: getHeaders(token)
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Delete failed');
    }
    return res.json();
  },

  async votePost(token: string, postId: string, direction: 'UP' | 'DOWN' | null) {
    const res = await fetch(`/api/posts/${postId}/vote`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ direction })
    });
    if (!res.ok) throw new Error('Vote update failed');
    return res.json();
  },

  // Nested comments endpoints
  async getComments(token: string, postId: string) {
    const res = await fetch(`/api/posts/${postId}/comments`, {
      headers: getHeaders(token)
    });
    if (!res.ok) throw new Error('Comments fetch failed');
    return res.json();
  },

  async addComment(token: string, postId: string, contentMd: string, parentId?: string | null) {
    const res = await fetch(`/api/posts/${postId}/comments`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ contentMd, parentId })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to add comment');
    return data;
  },

  // Rooms and details
  async getRooms(token: string) {
    const res = await fetch('/api/rooms', {
      headers: getHeaders(token)
    });
    if (!res.ok) throw new Error('Rooms load failed');
    return res.json();
  },

  async createRoom(token: string, body: any) {
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  }
};
