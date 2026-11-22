import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import CallbackWorkspace from './CallbackWorkspace';
import { callbackApi } from './callbackApi';

vi.mock('./callbackApi', () => ({
  callbackApi: vi.fn(),
  watchCallbacks: vi.fn(() => Promise.resolve()),
}));

describe('Customer CallbackWorkspace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads customer service requests and options', async () => {
    vi.mocked(callbackApi).mockImplementation((path: string) => {
      if (path.startsWith('/?')) {
        return Promise.resolve({
          items: [
            {
              id: 'cb-1',
              pest_issue: 'Ants',
              property_address: '123 Maple St',
              state: 'submitted',
              reported_at: '2026-11-20T12:00:00Z',
            },
          ],
        }) as any;
      }
      if (path === '/options') {
        return Promise.resolve({
          properties: [{ id: 'p-1', address: '123 Maple St', customer_id: 'c-1', customer_name: 'Alice' }],
          jobs: [],
        }) as any;
      }
      return Promise.resolve({ enabled: true, role: 'CUSTOMER' }) as any;
    });

    render(<CallbackWorkspace mode="customer" />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Service requests' })).toBeInTheDocument();
      expect(screen.getByText(/Reported /i)).toBeInTheDocument();
    });
  });
});
