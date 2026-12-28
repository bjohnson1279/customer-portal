import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, CalendarPlus, FileText, User, Calendar } from 'lucide-react';
import { signOut } from '../../auth';
import CustomerChatWidget from '../../features/chat/CustomerChatWidget';

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center gap-4">
          <Link to="/" className="text-xl font-bold text-blue-600">Service Portal</Link>
          <div className="hidden sm:flex items-center gap-5 text-sm font-medium">
            <Link to="/calendar" className={location.pathname === '/calendar' ? 'text-blue-700 underline' : 'text-gray-600 hover:text-blue-700'}>Calendar</Link>
            <Link to="/book" className={location.pathname === '/book' ? 'text-blue-700 underline' : 'text-gray-600 hover:text-blue-700'}>Book</Link>
            <Link to="/callbacks" className={location.pathname === '/callbacks' ? 'text-blue-700 underline' : 'text-gray-600 hover:text-blue-700'}>Service requests</Link>
            <Link to="/reports" className={location.pathname === '/reports' ? 'text-blue-700 underline' : 'text-gray-600 hover:text-blue-700'}>Reports</Link>
            <Link to="/invoices" className={location.pathname === '/invoices' ? 'text-blue-700 underline' : 'text-gray-600 hover:text-blue-700'}>Billing</Link>
            <Link to="/notifications" className={location.pathname === '/notifications' ? 'text-blue-700 underline' : 'text-gray-600 hover:text-blue-700'}>Notifications</Link>
            <Link to="/settings" className={location.pathname === '/settings' ? 'text-blue-700 underline' : 'text-gray-600 hover:text-blue-700'}>Settings</Link>
          </div>
          <Link to="/callbacks" className="sm:hidden text-blue-700 underline text-sm">Service requests</Link>
          <Link to="/settings" aria-label="Account settings" className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700">
            <User size={18} />
          </Link>
          <button onClick={signOut} className="text-sm font-medium text-gray-600 hover:text-blue-700">Sign out</button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-8">
        {children}
      </main>

      {/* Mobile-friendly bottom navigation mapping typical PWA app structures */}
      <nav className="bg-white border-t sm:hidden fixed bottom-0 w-full flex justify-around p-3 pb-safe">
        <Link to="/" className={`flex flex-col items-center ${location.pathname === '/' ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'}`}>
          <Home size={24} />
          <span className="text-xs mt-1">Home</span>
        </Link>
        <Link to="/calendar" className={`flex flex-col items-center ${location.pathname === '/calendar' ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'}`}>
          <Calendar size={24} />
          <span className="text-xs mt-1">Calendar</span>
        </Link>
        <Link to="/book" className={`flex flex-col items-center ${location.pathname === '/book' ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'}`}>
          <CalendarPlus size={24} />
          <span className="text-xs mt-1">Book</span>
        </Link>
        <Link to="/invoices" className="flex flex-col items-center text-gray-600 hover:text-blue-600">
          <FileText size={24} />
          <span className="text-xs mt-1">Invoices</span>
        </Link>
      </nav>

      <CustomerChatWidget />
    </div>
  );
}
