import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

const API_BASE = ((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');

export interface CustomerServiceReport {
  id: string;
  job_id: string;
  status: string;
  verified_products: { code?: string; trade_name?: string }[];
  chemical_applications: { product_name?: string; quantity?: number; unit?: string }[];
  unverified_warnings: string[];
  published_at: string | null;
}

export interface CustomerInspectionProposal {
  id: string;
  inspection_id: string;
  recommended_service: string;
  estimated_amount: string | number;
  notes: string;
  status: string;
  treatment_job_id?: string | null;
  decline_reason?: string | null;
}

async function authedJson<T>(path: string, body?: unknown): Promise<T> {
  const token = sessionStorage.getItem('crm_access_token');
  if (!token) {
    throw new Error('Sign in through your organization to view service reports and proposals.');
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.detail || 'Request failed');
  }
  return data as T;
}

export default function CustomerReportsAndProposals() {
  const [searchParams] = useSearchParams();
  const [reports, setReports] = useState<CustomerServiceReport[]>([]);
  const [inspectionId, setInspectionId] = useState(searchParams.get('inspection_id') || '');
  const [proposals, setProposals] = useState<CustomerInspectionProposal[]>([]);
  const [consentName, setConsentName] = useState('');
  const [declineReason, setDeclineReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  async function loadReports() {
    setBusy(true);
    setError('');
    try {
      const res = await authedJson<{ reports: CustomerServiceReport[] }>('/catalog/service-reports');
      setReports(res.reports || []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function loadProposals(targetId = inspectionId.trim()) {
    if (!targetId) return;
    setBusy(true);
    setError('');
    try {
      const res = await authedJson<{ proposals: CustomerInspectionProposal[] }>(`/inspections/${encodeURIComponent(targetId)}/proposals`);
      setProposals(res.proposals || []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (sessionStorage.getItem('crm_access_token')) {
      void loadReports();
      const initialInspection = searchParams.get('inspection_id');
      if (initialInspection) {
        void loadProposals(initialInspection);
      }
    }
  }, []);

  async function handleConsent(proposal: CustomerInspectionProposal) {
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const targetId = proposal.inspection_id || inspectionId.trim();
      const res = await authedJson<{ proposal: CustomerInspectionProposal; treatment_job_id: string }>(
        `/inspections/${encodeURIComponent(targetId)}/record_consent`,
        {
          proposal_id: proposal.id,
          ...(consentName.trim() ? { signature_data_url: `signed:${consentName.trim()}` } : {}),
        }
      );
      setProposals((prev) => prev.map((p) => (p.id === proposal.id ? res.proposal : p)));
      setConsentName('');
      setStatus(`Consent recorded! Draft treatment job ${res.treatment_job_id} created.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDecline(proposal: CustomerInspectionProposal) {
    if (!declineReason.trim()) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const targetId = proposal.inspection_id || inspectionId.trim();
      const res = await authedJson<{ proposal: CustomerInspectionProposal }>(
        `/inspections/${encodeURIComponent(targetId)}/decline_proposal`,
        { proposal_id: proposal.id, reason: declineReason.trim() }
      );
      setProposals((prev) => prev.map((p) => (p.id === proposal.id ? res.proposal : p)));
      setDeclineReason('');
      setStatus('Proposal declined.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6 pb-16 sm:pb-0">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Service Reports & Treatment Proposals</h1>
        <p className="text-gray-600 text-sm mt-1">
          Review published chemical compliance reports from completed visits and approve or decline inspection treatment proposals.
        </p>
      </div>

      {error && <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}
      {status && <div role="status" aria-live="polite" className="p-3 bg-green-50 border border-green-200 text-green-800 rounded-lg text-sm">{status}</div>}

      <section aria-label="Published service reports" className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-gray-900">Published Service Reports</h2>
          <button
            type="button"
            disabled={busy}
            onClick={() => void loadReports()}
            className="px-3 py-1.5 text-sm border rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            Refresh reports
          </button>
        </div>
        {reports.length === 0 ? (
          <p className="text-sm text-gray-500">No published service reports available yet.</p>
        ) : (
          <ul className="space-y-3">
            {reports.map((r) => (
              <li key={r.id} className="p-4 border rounded-lg space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-900">Report {r.id}</span>
                  <span className="px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-800 uppercase">{r.status}</span>
                </div>
                <p className="text-sm text-gray-600">
                  Job {r.job_id} · {(r.verified_products || []).length} verified products · {(r.chemical_applications || []).length} applications
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Inspection treatment proposals" className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Inspection Treatment Proposals</h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm text-gray-700 flex flex-col gap-1">
            Inspection ID
            <input
              value={inspectionId}
              onChange={(e) => setInspectionId(e.target.value)}
              placeholder="Enter inspection ID"
              className="border rounded-lg px-3 py-1.5 text-sm"
            />
          </label>
          <button
            type="button"
            disabled={busy || !inspectionId.trim()}
            onClick={() => void loadProposals()}
            className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            Load proposals
          </button>
        </div>

        {proposals.length > 0 && (
          <div className="space-y-4 pt-2 border-t">
            <div className="flex flex-wrap gap-4">
              <label className="text-sm text-gray-700 flex flex-col gap-1">
                Signed consent name
                <input
                  value={consentName}
                  onChange={(e) => setConsentName(e.target.value)}
                  placeholder="Jane Homeowner"
                  className="border rounded-lg px-3 py-1.5 text-sm"
                />
              </label>
              <label className="text-sm text-gray-700 flex flex-col gap-1">
                Decline reason
                <input
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  placeholder="Optional unless declining"
                  className="border rounded-lg px-3 py-1.5 text-sm"
                />
              </label>
            </div>
            <ul className="space-y-3">
              {proposals.map((p) => (
                <li key={p.id} className="p-4 border rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-900">
                      {p.recommended_service} (${p.estimated_amount})
                    </span>
                    <span className="text-xs uppercase px-2 py-0.5 rounded-full bg-gray-100 text-gray-800">{p.status}</span>
                  </div>
                  <p className="text-sm text-gray-600">{p.notes}</p>
                  {p.treatment_job_id && (
                    <p className="text-sm text-green-700">Scheduled treatment job: {p.treatment_job_id}</p>
                  )}
                  {p.decline_reason && (
                    <p className="text-sm text-gray-500">Decline reason: {p.decline_reason}</p>
                  )}
                  {p.status === 'proposed' && (
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleConsent(p)}
                        className="px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                      >
                        Approve &amp; Schedule Treatment
                      </button>
                      <button
                        type="button"
                        disabled={busy || !declineReason.trim()}
                        onClick={() => void handleDecline(p)}
                        className="px-3 py-1.5 text-sm border border-red-300 text-red-700 rounded-lg hover:bg-red-50 disabled:opacity-50"
                      >
                        Decline proposal
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
