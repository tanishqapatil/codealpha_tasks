/* ============================================================
   PLUME — API Client
   Wraps all backend endpoints
   ============================================================ */

const api = (() => {
  const BASE = '/api';

  async function request(path, opts = {}) {
    try {
      const res = await fetch(`${BASE}${path}`, {
        headers: { 'Content-Type': 'application/json', ...opts.headers },
        credentials: 'same-origin',
        ...opts,
        body: opts.body ? JSON.stringify(opts.body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error || `Error ${res.status}` };
      return data;
    } catch (e) {
      console.error('API error:', e);
      return { error: 'Network error' };
    }
  }

  // ---- Auth ----
  const login = (email, password) => request('/auth/login', { method: 'POST', body: { email, password } });
  const register = (data) => request('/auth/register', { method: 'POST', body: data });
  const logout = () => request('/auth/logout', { method: 'POST' });
  const me = () => request('/auth/me');

  // ---- Feed ----
  const feedExplore = () => request('/feed/explore');
  const feedFollowing = () => request('/feed/following');

  // ---- Posts ----
  const getPosts = () => request('/posts');
  const getPost = (id) => request(`/posts/${id}`);
  const createPost = (text, imageUrl) => request('/posts', { method: 'POST', body: { text, imageUrl } });
  const deletePost = (id) => request(`/posts/${id}`, { method: 'DELETE' });
  const togglePostLike = (id) => request(`/posts/${id}/like`, { method: 'POST' });
  const getPostComments = (id) => request(`/posts/${id}/comments`);
  const addComment = (postId, text, parentComment) => request(`/posts/${postId}/comments`, { method: 'POST', body: { text, parentComment } });

  // ---- Comments ----
  const deleteComment = (id) => request(`/comments/${id}`, { method: 'DELETE' });
  const toggleCommentLike = (id) => request(`/comments/${id}/like`, { method: 'POST' });

  // ---- Users ----
  const getUser = (username) => request(`/users/${username}`);
  const getUserPosts = (username) => request(`/users/${username}/posts`);
  const updateProfile = (data) => request('/users/me', { method: 'PUT', body: data });
  const toggleFollow = (username) => request(`/users/${username}/follow`, { method: 'POST' });
  const getFollowers = (username) => request(`/users/${username}/followers`);
  const getFollowing = (username) => request(`/users/${username}/following`);

  return {
    login, register, logout, me,
    feedExplore, feedFollowing,
    getPosts, getPost, createPost, deletePost, togglePostLike, getPostComments, addComment,
    deleteComment, toggleCommentLike,
    getUser, getUserPosts, updateProfile, toggleFollow, getFollowers, getFollowing,
  };
})();
