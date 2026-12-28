import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import Dashboard from './Dashboard';

vi.mock('axios');

describe('Customer Portal Dashboard', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  it('renders customer name, contracts, upcoming appointments, and recent history', async () => {
    (axios.get as any).mockResolvedValueOnce({
      data: {
        id: '33333333-3333-3333-3333-333333333331',
        name: 'Alice Johnson',
        contracts: [{ id: 'c1', cadence: 'QUARTERLY', recurringAmount: 149 }],
        properties: [{ id: 'p1', address: '123 Maple St' }],
        jobs: [
          { id: 'j1', status: 'scheduled', scheduledStart: '2026-12-01T10:00:00Z', propertyId: 'p1' },
          { id: 'j2', status: 'completed', scheduledStart: '2026-10-01T10:00:00Z', propertyId: 'p1' },
        ],
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <Dashboard />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByText(/Loading your account/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Alice Johnson!/i)).toBeInTheDocument();
      expect(screen.getByText(/1 upcoming appointments/i)).toBeInTheDocument();
      expect(screen.getByText(/QUARTERLY Service/i)).toBeInTheDocument();
      expect(screen.getByText('123 Maple St')).toBeInTheDocument();
      expect(screen.getByText('Completed Service')).toBeInTheDocument();
    });
  });

  it('lists a requested visit as awaiting confirmation, but not old or undated drafts', async () => {
    (axios.get as any).mockResolvedValueOnce({
      data: {
        id: 'c-1', name: 'Cara', contracts: [], properties: [{ id: 'p1', address: '9 Birch Rd' }],
        jobs: [
          { id: 'j1', status: 'draft', scheduledStart: new Date(Date.now() + 5 * 86400000).toISOString(), propertyId: 'p1' },
          { id: 'j2', status: 'draft', scheduledStart: '2020-01-01T10:00:00Z', propertyId: 'p1' },
          { id: 'j3', status: 'draft', scheduledStart: null, propertyId: 'p1' },
        ],
      },
    });
    render(<QueryClientProvider client={queryClient}><MemoryRouter><Dashboard /></MemoryRouter></QueryClientProvider>);
    expect(await screen.findByText('Awaiting confirmation')).toBeInTheDocument();
    expect(screen.getByText(/1 upcoming appointments/i)).toBeInTheDocument();
  });

  it('shows empty state when there are no upcoming appointments', async () => {
    (axios.get as any).mockResolvedValueOnce({
      data: {
        id: '33333333-3333-3333-3333-333333333331',
        name: 'Bob Smith',
        contracts: [],
        properties: [],
        jobs: [],
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <Dashboard />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/No upcoming appointments/i)).toBeInTheDocument();
    });
  });
});
