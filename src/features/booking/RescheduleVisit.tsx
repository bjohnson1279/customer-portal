import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle, Clock } from 'lucide-react';
import { useAccount } from '../account/useAccount';
import VisitTimePicker, { formatDay, formatWindow } from './VisitTimePicker';

export default function RescheduleVisit() {
  const { id = '' } = useParams();
  const queryClient = useQueryClient();
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const { data: customer, isLoading, isError } = useAccount();
  const job = customer?.jobs?.find((j: any) => j.id === id);
  const length = job?.scheduledEnd ? (Date.parse(job.scheduledEnd) - Date.parse(job.scheduledStart)) / 60000 : undefined;

  const move = useMutation({
    mutationFn: async () => (await axios.post(`/api/v1/booking/${id}/reschedule`, { date, time })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['account'] }),
    onError: () => {
      // The time may have just been taken, so show what is open now.
      setTime('');
      void queryClient.invalidateQueries({ queryKey: ['booking-slots', date] });
    },
  });

  if (move.isSuccess) {
    const confirmed = move.data.status === 'scheduled';
    const Icon = confirmed ? CheckCircle : Clock;
    return (
      <div role="status" className="max-w-lg mx-auto text-center p-8 bg-white rounded-xl shadow-sm border border-gray-100">
        <Icon size={48} className={`mx-auto mb-4 ${confirmed ? 'text-green-600' : 'text-blue-600'}`} />
        <h2 className="text-2xl font-bold text-gray-800">Your visit has moved</h2>
        <p className="text-gray-600 mt-2">{formatDay(date)}, {formatWindow(time, length)}</p>
        {!confirmed && (
          <p className="text-gray-600 mt-4">We hold this time while our office confirms it. Your home page shows when it is confirmed.</p>
        )}
        <Link to="/" className="inline-block mt-6 bg-blue-600 text-white font-medium px-5 py-3 rounded-lg shadow hover:bg-blue-700">Back to home</Link>
      </div>
    );
  }

  if (isLoading) return <div className="p-8 text-center text-gray-500">Loading your visit...</div>;
  if (isError) return <p role="alert" className="p-8 text-center text-red-700">We could not load your visit. Please refresh the page.</p>;
  if (!job?.canChange) {
    return (
      <div className="p-8 text-center text-gray-600">
        <p>This visit cannot be changed online. Please contact us and we will help.</p>
        <Link to="/" className="inline-block mt-4 text-blue-700 underline">Back to home</Link>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto pb-16 sm:pb-0">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Reschedule your visit</h2>
      <form
        onSubmit={e => { e.preventDefault(); move.mutate(); }}
        className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-5"
      >
        <div>
          <p className="text-sm font-medium text-gray-700">Current time</p>
          <p className="text-gray-800">{new Date(job.scheduledStart).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })}</p>
          <p className="text-sm text-gray-500">{customer.properties?.find((p: any) => p.id === job.propertyId)?.address}</p>
        </div>

        <VisitTimePicker
          date={date}
          time={time}
          onDate={day => { setDate(day); setTime(''); move.reset(); }}
          onTime={setTime}
          jobId={id}
          length={length}
        />

        {move.isError && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 p-3 rounded-lg">
            {(move.error as any)?.response?.data?.error || 'We could not move this visit. Please try again or contact us.'}
          </p>
        )}

        <div className="flex flex-col sm:flex-row-reverse gap-3 pt-2">
          <button
            type="submit"
            disabled={!date || !time || move.isPending}
            className="flex-1 bg-blue-600 text-white font-medium p-3 rounded-lg shadow hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            {move.isPending ? 'Moving...' : 'Move this visit'}
          </button>
          <Link to="/" className="flex-1 text-center border border-gray-300 text-gray-700 font-medium p-3 rounded-lg hover:bg-gray-50">Keep current time</Link>
        </div>
      </form>
    </div>
  );
}
