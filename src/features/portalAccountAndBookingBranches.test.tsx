import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import Dashboard from './account/Dashboard';
import BookingForm from './booking/BookingForm';
import { SignAgreement } from './agreements/SignAgreement';

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const mockSigState = {
  empty: true,
  clear: vi.fn(),
  toDataURL: vi.fn(() => 'data:image/png;base64,AAA'),
};

vi.mock('react-signature-canvas', async () => {
  const React = await import('react');
  return {
    default: React.forwardRef((_props: any, ref: any) => {
      React.useImperativeHandle(ref, () => ({
        isEmpty: () => mockSigState.empty,
        clear: mockSigState.clear,
        getCanvas: () => ({ toDataURL: mockSigState.toDataURL }),
      }));
      return <canvas data-testid="sig-canvas" />;
    }),
  };
});

function renderWithProviders(ui: React.ReactElement, initialEntries = ['/']) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Customer Portal Account, BookingForm & SignAgreement Branches', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSigState.empty = true;
  });

  describe('Dashboard', () => {
    it('renders Customer not found when query returns null', async () => {
      vi.mocked(axios.get).mockResolvedValueOnce({ data: null } as any);
      renderWithProviders(<Dashboard />);
      expect(await screen.findByText('Customer not found.')).toBeInTheDocument();
    });

    it('renders active contracts, upcoming appointments, and recent service history', async () => {
      vi.mocked(axios.get).mockResolvedValueOnce({
        data: {
          id: 'c-1',
          name: 'Alice',
          properties: [{ id: 'p-1', address: '123 Oak St' }],
          contracts: [{ id: 'sc-1', cadence: 'Quarterly', recurringAmount: 149 }],
          jobs: [
            { id: 'j-1', status: 'in_progress', scheduledStart: '2026-06-10T10:00:00Z', propertyId: 'p-1' },
            { id: 'j-2', status: 'scheduled', scheduledStart: null, propertyId: 'p-1' },
            { id: 'j-3', status: 'completed', scheduledStart: '2026-05-01T09:00:00Z', propertyId: 'p-1' },
            { id: 'j-4', status: 'invoiced', scheduledStart: null, propertyId: 'p-1' },
          ],
        },
      } as any);

      renderWithProviders(<Dashboard />);

      await waitFor(() => {
        expect(screen.getByText('Welcome back, Alice!')).toBeInTheDocument();
        expect(screen.getByText(/You have 2 upcoming appointments/i)).toBeInTheDocument();
        expect(screen.getByText('Quarterly Service')).toBeInTheDocument();
        expect(screen.getByText('Date TBD')).toBeInTheDocument();
        expect(screen.getByText('Unknown Date')).toBeInTheDocument();
      });
    });

    it('renders empty upcoming appointments state when customer has no upcoming jobs', async () => {
      vi.mocked(axios.get).mockResolvedValueOnce({
        data: {
          id: 'c-1',
          name: 'Bob',
          properties: [],
          contracts: [],
          jobs: [],
        },
      } as any);

      renderWithProviders(<Dashboard />);
      expect(await screen.findByText('No upcoming appointments.')).toBeInTheDocument();
    });
  });

  describe('BookingForm', () => {
    it('loads properties, fills form, submits POST /api/v1/jobs, and navigates home', async () => {
      vi.mocked(axios.get).mockResolvedValueOnce({
        data: {
          id: 'c-1',
          properties: [
            { id: 'p-1', address: '100 First Ave' },
            { id: 'p-2', address: '200 Second Ave' },
          ],
        },
      } as any);
      vi.mocked(axios.post).mockResolvedValueOnce({ data: { id: 'job-new' } } as any);

      renderWithProviders(
        <Routes>
          <Route path="/book" element={<BookingForm />} />
          <Route path="/" element={<div>Home Route</div>} />
        </Routes>,
        ['/book']
      );

      await waitFor(() => {
        expect(screen.getByText('200 Second Ave')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByRole('combobox'), { target: { value: 'p-2' } });
      const dtInput = document.querySelector('input[type="datetime-local"]') as HTMLInputElement;
      fireEvent.change(dtInput, { target: { value: '2026-07-15T10:30' } });
      fireEvent.change(screen.getByPlaceholderText(/Describe the pest issue/i), {
        target: { value: 'Ants in kitchen' },
      });

      fireEvent.click(screen.getByRole('button', { name: /Confirm Booking/i }));

      await waitFor(() => {
        expect(axios.post).toHaveBeenCalledWith(
          '/api/v1/jobs',
          expect.objectContaining({
            propertyId: 'p-2',
            status: 'draft',
            notes: 'Ants in kitchen',
          })
        );
        expect(screen.getByText('Home Route')).toBeInTheDocument();
      });
    });
  });

  describe('SignAgreement', () => {
    it('warns on empty signature, clears canvas, submits signature, and handles POST error', async () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(axios.post)
        .mockResolvedValueOnce({ data: { ok: true } } as any)
        .mockRejectedValueOnce(new Error('sign failed'))
        .mockRejectedValueOnce({ response: { data: { error: 'This agreement is already signed' } } });

      renderWithProviders(
        <Routes>
          <Route path="/agreements/:id/sign" element={<SignAgreement />} />
          <Route path="/" element={<div>Signed Home</div>} />
        </Routes>,
        ['/agreements/ag-99/sign']
      );

      // Empty signature guard
      fireEvent.click(screen.getByRole('button', { name: /Submit Signature/i }));
      expect(screen.getByText('Please provide a signature.')).toBeInTheDocument();

      // Clear button
      fireEvent.click(screen.getByRole('button', { name: /Clear/i }));
      expect(mockSigState.clear).toHaveBeenCalled();

      // Valid submission
      mockSigState.empty = false;
      fireEvent.click(screen.getByRole('button', { name: /Submit Signature/i }));
      await waitFor(() => {
        expect(axios.post).toHaveBeenCalledWith(
          '/api/v1/agreements/ag-99/sign',
          expect.objectContaining({ signatureSvg: 'data:image/png;base64,AAA' })
        );
        expect(screen.getByText('Agreement signed successfully!')).toBeInTheDocument();
      });

      cleanup();
      renderWithProviders(
        <Routes>
          <Route path="/agreements/:id/sign" element={<SignAgreement />} />
        </Routes>,
        ['/agreements/ag-99/sign']
      );

      // Failure path, then the API's own reason
      fireEvent.click(screen.getByRole('button', { name: /Submit Signature/i }));
      expect(await screen.findByText('Failed to submit signature.')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Submit Signature/i }));
      expect(await screen.findByText('This agreement is already signed')).toBeInTheDocument();

      errSpy.mockRestore();
    });
  });
});
