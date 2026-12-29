import { useAccount } from './useAccount';
import VisitActions from './VisitActions';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle } from 'lucide-react';

export default function Dashboard() {
  const { data: customer, isLoading } = useAccount();

  if (isLoading) return <div className="p-8 text-center text-gray-500">Loading your account...</div>;
  if (!customer) return <div className="p-8 text-center text-red-500">Customer not found.</div>;

  // A draft with a future time is a visit the customer asked for and the office has not confirmed.
  const isRequest = (j: any) => j.status === 'draft' && Boolean(j.scheduledStart) && new Date(j.scheduledStart) > new Date();
  const upcomingJobs = customer.jobs.filter((j: any) => j.status === 'scheduled' || j.status === 'in_progress' || isRequest(j));
  const pastJobs = customer.jobs
    .filter((j: any) => j.status === 'completed' || j.status === 'invoiced')
    .sort((a: any, b: any) => String(b.scheduledStart || '').localeCompare(String(a.scheduledStart || '')));

  return (
    <div className="space-y-6 pb-16 sm:pb-0">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-6 rounded-xl shadow-md">
        <h2 className="text-xl font-bold">Welcome back, {customer.name}!</h2>
        <p className="text-blue-100 text-sm mt-1">You have {upcomingJobs.length} upcoming appointments.</p>
        
        <div className="mt-6 flex gap-3">
          <Link to="/callbacks" className="bg-white text-blue-700 px-4 py-2 rounded-lg">Report a service problem</Link>
          <Link to="/book" className="bg-white text-blue-700 px-4 py-2 rounded-lg font-medium shadow hover:bg-gray-50 text-sm inline-flex items-center gap-2">
            <Calendar size={16} /> Book Service
          </Link>
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-lg mb-3">Active Subscriptions</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {customer.contracts.map((c: any) => (
            <div key={c.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center">
              <div>
                <p className="font-medium text-gray-800">{c.cadence} Service</p>
                <p className="text-sm text-gray-500">${c.recurringAmount} / term</p>
              </div>
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full uppercase">Active</span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-lg mb-3">Upcoming Appointments</h3>
        {upcomingJobs.length === 0 ? (
          <p className="text-gray-500 text-sm bg-white p-4 rounded-xl border border-gray-100 text-center">No upcoming appointments.</p>
        ) : (
          <div className="space-y-3">
            {upcomingJobs.map((job: any) => (
              <div key={job.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-medium text-gray-800">Pest Control Visit</span>
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full uppercase">{isRequest(job) ? 'Awaiting confirmation' : job.status.replace('_', ' ')}</span>
                </div>
                <p className="text-gray-500 text-sm">
                  {job.scheduledStart ? new Date(job.scheduledStart).toLocaleString() : 'Date TBD'}
                </p>
                <p className="text-gray-500 text-sm mt-1">{customer.properties.find((p:any) => p.id === job.propertyId)?.address}</p>
                <VisitActions job={job} />
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h3 className="font-semibold text-lg mb-3">Recent Service History</h3>
        <div className="space-y-3">
          {pastJobs.slice(0, 3).map((job: any) => (
            <div key={job.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex gap-4">
              <div className="mt-1 text-green-500"><CheckCircle size={20} /></div>
              <div>
                <span className="font-medium text-gray-800 block">Completed Service</span>
                <span className="text-gray-500 text-sm block">
                  {job.scheduledStart ? new Date(job.scheduledStart).toLocaleDateString() : 'Unknown Date'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
