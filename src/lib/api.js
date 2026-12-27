// API client for StoryLearn Pages Functions.
// A token provider is registered by the Clerk integration so every request
// carries a verified Clerk session token.

let tokenProvider = null;

export function setTokenProvider(fn) {
  tokenProvider = fn;
}

export class ApiError extends Error {
  constructor(status, message, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function apiFetch(path, { method = 'GET', body, signal } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (tokenProvider) {
    const token = await tokenProvider();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text.slice(0, 200) };
    }
  }

  if (!res.ok) {
    throw new ApiError(res.status, data?.error || data?.message || `Request failed (${res.status})`, data);
  }
  return data;
}

export const api = {
  health: () => apiFetch('/api/health'),
  generateStory: (config) => apiFetch('/api/stories/generate', { method: 'POST', body: config }),
  getStory: (id) => apiFetch(`/api/stories/${id}`),
  submitSummary: (storyId, content) =>
    apiFetch('/api/summaries/submit', { method: 'POST', body: { story_id: storyId, content } }),
  gradeSummary: (summaryId) => apiFetch(`/api/summaries/${summaryId}/grade`, { method: 'POST' }),
  getAssessment: (summaryId) => apiFetch(`/api/assessments/${summaryId}`),
  listVocabulary: (params = {}) => {
    const q = new URLSearchParams();
    if (params.language) q.set('language', params.language);
    if (params.q) q.set('q', params.q);
    const s = q.toString();
    return apiFetch(`/api/vocabulary${s ? `?${s}` : ''}`);
  },
  saveVocabulary: (entry) => apiFetch('/api/vocabulary', { method: 'POST', body: entry }),
  deleteVocabulary: (id) => apiFetch(`/api/vocabulary/${id}`, { method: 'DELETE' }),
  getProgress: () => apiFetch('/api/progress'),
  getHistory: () => apiFetch('/api/history'),
  getSettings: () => apiFetch('/api/user/settings'),
  putSettings: (settings) => apiFetch('/api/user/settings', { method: 'PUT', body: settings }),
};
