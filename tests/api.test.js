import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiFetch, ApiError, setTokenProvider } from '../src/lib/api.js';

describe('apiFetch', () => {
  beforeEach(() => {
    setTokenProvider(null);
    vi.restoreAllMocks();
  });

  it('sends JSON and returns parsed data', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    );
    const res = await apiFetch('/api/health');
    expect(res.ok).toBe(true);
    expect(fetch).toHaveBeenCalledWith('/api/health', expect.objectContaining({ method: 'GET' }));
  });

  it('attaches the bearer token when a provider is set', async () => {
    setTokenProvider(async () => 'tok123');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
    await apiFetch('/api/progress');
    const headers = fetch.mock.calls[0][1].headers;
    expect(headers.Authorization).toBe('Bearer tok123');
  });

  it('throws ApiError with status on failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'Nope' }), { status: 403 })
    );
    await expect(apiFetch('/api/x')).rejects.toMatchObject({ status: 403, message: 'Nope' });
  });

  it('handles non-JSON error bodies', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('bad gateway', { status: 502 }));
    await expect(apiFetch('/api/x')).rejects.toBeInstanceOf(ApiError);
  });
});
