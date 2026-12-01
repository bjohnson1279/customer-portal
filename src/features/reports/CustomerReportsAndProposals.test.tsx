import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CustomerReportsAndProposals from './CustomerReportsAndProposals';

describe('CustomerReportsAndProposals (Slice 3 Customer Portal)', () => {
  beforeEach(() => {
    sessionStorage.setItem('crm_access_token', 'tok-cust-1');
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it('loads published service reports, approves a proposal with consent, and declines another', async () => {
    const mockFetch = vi.mocked(fetch);
    mockFetch.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/catalog/service-reports')) {
        return {
          ok: true,
          json: async () => ({
            reports: [
              {
                id: 'rep-10',
                job_id: 'job-99',
                status: 'published',
                verified_products: [{ code: 'P-1', trade_name: 'Termidor' }],
                chemical_applications: [{ product_name: 'Termidor', quantity: 2, unit: 'oz' }],
                unverified_warnings: [],
                published_at: '2026-11-30T12:00:00Z',
              },
            ],
          }),
        } as Response;
      }
      if (url.endsWith('/inspections/insp-7/proposals')) {
        return {
          ok: true,
          json: async () => ({
            proposals: [
              {
                id: 'prop-1',
                inspection_id: 'insp-7',
                recommended_service: 'Termite Perimeter Treatment',
                estimated_amount: '750.00',
                notes: 'Recommended after garage inspection',
                status: 'proposed',
              },
              {
                id: 'prop-2',
                inspection_id: 'insp-7',
                recommended_service: 'Attic Baiting',
                estimated_amount: '250.00',
                notes: 'Optional add-on',
                status: 'proposed',
              },
            ],
          }),
        } as Response;
      }
      if (url.endsWith('/inspections/insp-7/record_consent') && init?.method === 'POST') {
        return {
          ok: true,
          json: async () => ({
            proposal: {
              id: 'prop-1',
              inspection_id: 'insp-7',
              recommended_service: 'Termite Perimeter Treatment',
              estimated_amount: '750.00',
              notes: 'Recommended after garage inspection',
              status: 'accepted',
              treatment_job_id: 'job-treat-55',
            },
            treatment_job_id: 'job-treat-55',
          }),
        } as Response;
      }
      if (url.endsWith('/inspections/insp-7/decline_proposal') && init?.method === 'POST') {
        return {
          ok: true,
          json: async () => ({
            proposal: {
              id: 'prop-2',
              inspection_id: 'insp-7',
              recommended_service: 'Attic Baiting',
              estimated_amount: '250.00',
              notes: 'Optional add-on',
              status: 'declined',
              decline_reason: 'Not needed right now',
            },
          }),
        } as Response;
      }
      return { ok: false, json: async () => ({ error: 'Not found' }) } as Response;
    });

    render(
      <MemoryRouter initialEntries={['/reports?inspection_id=insp-7']}>
        <CustomerReportsAndProposals />
      </MemoryRouter>
    );

    await waitFor(() =>
      expect(screen.getByLabelText('Published service reports')).toHaveTextContent(
        'Report rep-10'
      )
    );
    expect(screen.getByLabelText('Published service reports')).toHaveTextContent('1 verified products · 1 applications');

    await waitFor(() =>
      expect(screen.getByLabelText('Inspection treatment proposals')).toHaveTextContent('Termite Perimeter Treatment ($750.00)')
    );

    fireEvent.change(screen.getByLabelText('Signed consent name'), { target: { value: 'Jane Homeowner' } });
    fireEvent.click(screen.getAllByText('Approve & Schedule Treatment')[0]);
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Consent recorded! Draft treatment job job-treat-55 created.')
    );

    fireEvent.change(screen.getByLabelText('Decline reason'), { target: { value: 'Not needed right now' } });
    fireEvent.click(screen.getByText('Decline proposal'));
    await waitFor(() =>
      expect(screen.getByLabelText('Inspection treatment proposals')).toHaveTextContent('Decline reason: Not needed right now')
    );
  });

  it('shows sign-in error when unauthenticated and user clicks refresh', async () => {
    sessionStorage.clear();
    render(
      <MemoryRouter>
        <CustomerReportsAndProposals />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Refresh reports'));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Sign in through your organization')
    );
  });
});
