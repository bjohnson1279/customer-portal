import { describe, it, expect, beforeEach, vi } from 'vitest';
import { callbackApi, CallbackHttpError, watchCallbacks } from './callbackApi';

const jwt = (id = 'cust-1', tenantId = 'tenant-1') =>
  `h.${btoa(JSON.stringify({ id, tenantId })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.s`;

describe('Customer Portal callbackApi & watchCallbacks', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
  });

  it('rejects with 401 when unauthenticated', async () => {
    await expect(callbackApi('/settings')).rejects.toBeInstanceOf(CallbackHttpError);
    await expect(callbackApi('/settings')).rejects.toMatchObject({ status: 401 });
  });

  it('caches GET responses and returns cached payload when offline', async () => {
    sessionStorage.setItem('crm_access_token', jwt());
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ items: [{ id: 'c-1' }] }),
    } as Response);

    expect(await callbackApi('/?state=open')).toEqual({ items: [{ id: 'c-1' }] });
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    expect(await callbackApi('/?state=open')).toEqual({ items: [{ id: 'c-1' }] });
  });

  it('sends POST payload and surfaces server error message', async () => {
    sessionStorage.setItem('crm_access_token', jwt());
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: 'Invalid callback payload' }),
    } as Response);

    await expect(callbackApi('/', { description: '' })).rejects.toMatchObject({
      status: 400,
      message: 'Invalid callback payload',
    });
  });

  it('streams SSE callback events and invokes changed()', async () => {
    const changed = vi.fn();
    const ctrl = new AbortController();
    await watchCallbacks(ctrl.signal, changed);
    expect(changed).not.toHaveBeenCalled();

    sessionStorage.setItem('crm_access_token', jwt());
    const chunks = [new TextEncoder().encode('event: callbacks\ndata: {}\n\n')];
    let i = 0;
    const releaseLock = vi.fn();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      body: {
        getReader: () => ({
          read: async () => (i < chunks.length ? { done: false, value: chunks[i++] } : { done: true, value: undefined }),
          releaseLock,
        }),
      },
    } as unknown as Response);

    await watchCallbacks(ctrl.signal, changed);
    expect(changed).toHaveBeenCalledTimes(1);
    expect(releaseLock).toHaveBeenCalledTimes(1);
  });
});
