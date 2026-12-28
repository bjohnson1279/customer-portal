import { beforeEach, describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import { getToken, installAuth, saveToken, SIGNED_OUT } from './auth';

installAuth();

const respond = (status: number) => vi.fn(async (config: any) => {
  if (status < 400) return { status, data: {}, headers: {}, config, statusText: '' };
  throw Object.assign(new Error('refused'), { response: { status }, config });
});

describe('installAuth', () => {
  beforeEach(() => sessionStorage.clear());

  it('adds the session token to API calls only, and keeps an explicit header', async () => {
    const adapter = respond(200);
    await axios.get('/api/v1/customers/me', { adapter });
    saveToken('tok');
    await axios.get('/api/v1/customers/me', { adapter });
    await axios.get('https://elsewhere.example/', { adapter });
    await axios.get('/api/v1/jobs', { adapter, headers: { Authorization: 'Bearer own' } });
    expect(adapter.mock.calls.map(([c]) => c.headers.get('Authorization') ?? null)).toEqual([null, 'Bearer tok', null, 'Bearer own']);
  });

  it('signs out on 401 but not on 403', async () => {
    const onSignedOut = vi.fn();
    window.addEventListener(SIGNED_OUT, onSignedOut);
    saveToken('tok');
    await expect(axios.get('/api/v1/x', { adapter: respond(403) })).rejects.toThrow('refused');
    expect(getToken()).toBe('tok');
    await expect(axios.get('/api/v1/x', { adapter: respond(401) })).rejects.toThrow('refused');
    expect(getToken()).toBeNull();
    expect(onSignedOut).toHaveBeenCalledTimes(1);
    window.removeEventListener(SIGNED_OUT, onSignedOut);
  });
});
