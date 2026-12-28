import React, { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import SignatureCanvas from 'react-signature-canvas';

export const SignAgreement: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const sigCanvas = useRef<SignatureCanvas>(null);
  const [status, setStatus] = useState<string | null>(null);

  const clearSignature = () => {
    sigCanvas.current?.clear();
  };

  const [submitting, setSubmitting] = useState(false);

  const submitSignature = async () => {
    if (!sigCanvas.current || sigCanvas.current.isEmpty()) {
      setStatus('Please provide a signature.');
      return;
    }
    
    // Not getTrimmedCanvas(): its trim-canvas dependency throws once bundled by Vite.
    const dataURL = sigCanvas.current.getCanvas().toDataURL('image/png');
    
    try {
      setSubmitting(true);
      setStatus('Submitting...');
      await axios.post(`/api/v1/agreements/${id}/sign`, {
        signatureSvg: dataURL,
      });
      setStatus('Agreement signed successfully!');
      setTimeout(() => navigate('/'), 2000);
    } catch (error: any) {
      console.error(error);
      setSubmitting(false);
      setStatus(error?.response?.data?.error || 'Failed to submit signature.');
    }
  };

  return (
    <div className="p-4 max-w-lg mx-auto bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-4">Sign Agreement</h2>
      <p className="mb-4 text-gray-600">Please review your agreement and sign below.</p>
      
      {status && <div className="mb-4 text-sm font-medium text-blue-600">{status}</div>}
      
      <div className="border-2 border-gray-300 rounded mb-4">
        <SignatureCanvas
          ref={sigCanvas}
          canvasProps={{ className: 'w-full h-48' }}
        />
      </div>
      
      <div className="flex justify-end gap-2">
        <button
          onClick={clearSignature}
          className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
        >
          Clear
        </button>
        <button
          onClick={submitSignature}
          disabled={submitting}
          className="disabled:opacity-70 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Submit Signature
        </button>
      </div>
    </div>
  );
};
