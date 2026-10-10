import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Dashboard from './features/account/Dashboard';
import BookingForm from './features/booking/BookingForm';

import ContactManagement from './features/account/ContactManagement';
import ServiceCalendar from './features/account/ServiceCalendar';
import { SignAgreement } from './features/agreements/SignAgreement';
import CallbackWorkspace from './features/callbacks/CallbackWorkspace';

function App() {
  useEffect(() => {
    const evtSource = new EventSource('http://localhost:8000/api/events');
    evtSource.addEventListener('tech_updated', (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.status === 'en_route') {
          alert('Your technician is en route!');
        }
      } catch (err) {
        console.error(err);
      }
    });
    return () => evtSource.close();
  }, []);

  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/book" element={<BookingForm />} />
          <Route path="/callbacks" element={<CallbackWorkspace mode="customer" />} />
          <Route path="/calendar" element={<ServiceCalendar />} />
          <Route path="/settings" element={<ContactManagement />} />
          <Route path="/agreements/:id/sign" element={<SignAgreement />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
