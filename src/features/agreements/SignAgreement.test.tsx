import { forwardRef, useImperativeHandle } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { SignAgreement } from './SignAgreement';

vi.mock('axios', () => ({
  default: { post: vi.fn() },
}));

let mockEmpty = false;
vi.mock('react-signature-canvas', () => ({
  default: forwardRef((_props: any, ref: any) => {
    useImperativeHandle(ref, () => ({
      clear: vi.fn(),
      isEmpty: () => mockEmpty,
      getTrimmedCanvas: () => ({ toDataURL: () => 'data:image/png;base64,abc' }),
    }));
    return <canvas data-testid="sig-canvas" />;
  }),
}));

describe('SignAgreement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEmpty = false;
  });

  it('validates empty signature and submits drawn signature to API', async () => {
    mockEmpty = true;
    render(
      <MemoryRouter initialEntries={['/agreements/agr-1/sign']}>
        <Routes>
          <Route path="/agreements/:id/sign" element={<SignAgreement />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Submit Signature/i }));
    expect(screen.getByText('Please provide a signature.')).toBeInTheDocument();

    mockEmpty = false;
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { ok: true } } as any);
    fireEvent.click(screen.getByRole('button', { name: /Submit Signature/i }));

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith(
        '/api/v1/agreements/agr-1/sign',
        expect.objectContaining({ signatureImage: 'data:image/png;base64,abc' })
      );
      expect(screen.getByText('Agreement signed successfully!')).toBeInTheDocument();
    });
  });
});
