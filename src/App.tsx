import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Dashboard from './features/account/Dashboard';
import BookingForm from './features/booking/BookingForm';

import ContactManagement from './features/account/ContactManagement';
import NotificationSettings from './features/account/NotificationSettings';
import SurveyWidget from './features/account/SurveyWidget';
import ServiceCalendar from './features/account/ServiceCalendar';
import { SignAgreement } from './features/agreements/SignAgreement';
import CallbackWorkspace from './features/callbacks/CallbackWorkspace';
import { PaymentMethod } from './features/billing/PaymentMethod';
import CustomerReportsAndProposals from './features/reports/CustomerReportsAndProposals';

function SurveyRoute() {
  const { id = '' } = useParams();
  return <SurveyWidget surveyId={id} />;
}

function InvoicesAndBillingPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Invoices & Payment Methods</h1>
        <p className="text-gray-500 mt-1">Manage your saved payment method for recurring services and invoices.</p>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <PaymentMethod />
      </div>
    </div>
  );
}

function App() {
  useEffect(() => {
    const evtSource = new EventSource('/api/events');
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
          <Route path="/reports" element={<CustomerReportsAndProposals />} />
          <Route path="/calendar" element={<ServiceCalendar />} />
          <Route path="/invoices" element={<InvoicesAndBillingPage />} />
          <Route path="/settings" element={<ContactManagement />} />
          <Route path="/notifications" element={<NotificationSettings />} />
          <Route path="/surveys/:id" element={<SurveyRoute />} />
          <Route path="/agreements/:id/sign" element={<SignAgreement />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
