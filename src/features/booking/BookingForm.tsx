import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:8002/api/v1';
const MOCK_CUSTOMER_ID = '33333333-3333-3333-3333-333333333331';
const MOCK_TENANT_ID = '11111111-1111-1111-1111-111111111111';

export default function BookingForm() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [date, setDate] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [description, setDescription] = useState('');

  const { data: customer } = useQuery({
    queryKey: ['customer', MOCK_CUSTOMER_ID],
    queryFn: async () => (await axios.get(`${API_BASE}/customers/${MOCK_CUSTOMER_ID}`)).data
  });

  const createJobMutation = useMutation({
    mutationFn: async () => {
      return axios.post(`${API_BASE}/jobs`, {
        tenantId: MOCK_TENANT_ID,
        customerId: MOCK_CUSTOMER_ID,
        propertyId: propertyId || (customer?.properties[0]?.id),
        status: 'draft',
        scheduledStart: date ? new Date(date).toISOString() : null,
        notes: description
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', MOCK_CUSTOMER_ID] });
      navigate('/');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createJobMutation.mutate();
  };

  return (
    <div className="max-w-lg mx-auto pb-16 sm:pb-0">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Book a Service</h2>
      
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Service Address</label>
          <select 
            value={propertyId}
            onChange={e => setPropertyId(e.target.value)}
            className="w-full border border-gray-300 rounded-lg p-2.5 bg-gray-50 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            required
          >
            {customer?.properties.map((p: any) => (
              <option key={p.id} value={p.id}>{p.address}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Preferred Date</label>
          <input 
            type="datetime-local" 
            value={date} 
            onChange={e => setDate(e.target.value)}
            className="w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" 
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Issue Description (Optional)</label>
          <textarea 
            rows={4} 
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Describe the pest issue or service request..."
            className="w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" 
          />
        </div>

        <button 
          type="submit" 
          disabled={createJobMutation.isPending}
          className="w-full bg-blue-600 text-white font-medium p-3 rounded-lg shadow mt-4 hover:bg-blue-700 disabled:opacity-70 transition-colors"
        >
          {createJobMutation.isPending ? 'Confirming...' : 'Confirm Booking'}
        </button>
      </form>
    </div>
  );
}
