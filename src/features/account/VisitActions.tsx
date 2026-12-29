import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Link } from 'react-router-dom';

const button = 'px-3 py-2 rounded-lg text-sm font-medium border';

/** Reschedule and Cancel for one upcoming visit. The API decides which visits can still change. */
export default function VisitActions({ job }: { job: { id: string; status: string; canChange?: boolean } }) {
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const reload = () => queryClient.invalidateQueries({ queryKey: ['account'] });
  const cancel = useMutation({
    mutationFn: async () => (await axios.post(`/api/v1/booking/${job.id}/cancel`)).data,
    onSuccess: reload,
  });

  if (!job.canChange) {
    return job.status === 'in_progress' ? null : <p className="text-gray-500 text-sm mt-3">To change this visit, please contact us.</p>;
  }
  if (!asking) {
    return (
      <div className="mt-3 flex gap-2">
        <Link to={`/visits/${job.id}/reschedule`} className={`${button} border-gray-300 text-gray-700 hover:bg-gray-50`}>Reschedule</Link>
        <button type="button" onClick={() => setAsking(true)} className={`${button} border-gray-300 text-red-700 hover:bg-red-50`}>Cancel visit</button>
      </div>
    );
  }
  return (
    <div role="group" aria-label="Cancel this visit" className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200">
      <p className="text-sm text-gray-800">Cancel this visit? Your time will be given up.</p>
      {cancel.isError && (
        <p role="alert" className="text-sm text-red-700 mt-1">
          {(cancel.error as any)?.response?.data?.error || 'We could not cancel this visit. Please try again or contact us.'}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={cancel.isPending || cancel.isSuccess}
          onClick={() => cancel.mutate()}
          className={`${button} border-red-700 bg-red-700 text-white hover:bg-red-800 disabled:opacity-60`}
        >
          {cancel.isPending ? 'Cancelling...' : 'Yes, cancel it'}
        </button>
        <button type="button" onClick={() => { setAsking(false); cancel.reset(); }} className={`${button} border-gray-300 bg-white text-gray-700 hover:bg-gray-50`}>Keep it</button>
      </div>
    </div>
  );
}
