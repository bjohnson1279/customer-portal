import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, CalendarPlus, FileText, User, Calendar } from 'lucide-react';
import CustomerChatWidget from '../../features/chat/CustomerChatWidget';

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-blue-600">Service Portal</h1>
          <Link to="/callbacks" className="text-blue-700 underline">Service requests</Link>
          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700">
            <User size={18} />
          </div>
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
