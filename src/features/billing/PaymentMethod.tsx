import React, { useState } from 'react';
import axios from 'axios';
import { CreditCard, CheckCircle, AlertCircle } from 'lucide-react';

const API_BASE = '/api/v1';

export const PaymentMethod: React.FC = () => {
  const [cardholderName, setCardholderName] = useState('');
  const [methodType, setMethodType] = useState<'credit_card' | 'ach'>('credit_card');
  const [last4, setLast4] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaved(false);

    if (!cardholderName.trim() || !/^\d{4}$/.test(last4.trim())) {
      setError('Please enter the account holder name and the last 4 digits.');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API_BASE}/finance/payments`, {
        method: methodType,
        cardholderName: cardholderName.trim(),
        last4: last4.trim(),
      });
      setSaved(true);
      setLast4('');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Unable to save payment method right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="payment-method-type" className="block text-sm font-medium text-gray-700 mb-1">
          Payment Type
        </label>
        <select
          id="payment-method-type"
          value={methodType}
          onChange={(e) => setMethodType(e.target.value as 'credit_card' | 'ach')}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="credit_card">Credit / Debit Card</option>
          <option value="ach">Bank Account (ACH)</option>
        </select>
      </div>

      <div>
        <label htmlFor="payment-holder-name" className="block text-sm font-medium text-gray-700 mb-1">
          Account Holder Name
        </label>
        <input
          id="payment-holder-name"
          type="text"
          value={cardholderName}
          onChange={(e) => setCardholderName(e.target.value)}
          placeholder="Jane Doe"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          required
        />
      </div>

      <div>
        <label htmlFor="payment-last4" className="block text-sm font-medium text-gray-700 mb-1">
          Last 4 Digits
        </label>
        <input
          id="payment-last4"
          type="text"
          inputMode="numeric"
          maxLength={4}
          value={last4}
          onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
          placeholder="4242"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          required
        />
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 p-3 rounded-lg">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {saved && (
        <div role="status" className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded-lg">
          <CheckCircle size={16} />
          <span>Payment method saved.</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-5 rounded-lg transition-colors disabled:opacity-50"
      >
        <CreditCard size={18} />
        {loading ? 'Processing...' : 'Save Payment Method'}
      </button>
    </form>
  );
};
