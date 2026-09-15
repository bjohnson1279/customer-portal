import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Dashboard from './features/account/Dashboard';
import BookingForm from './features/booking/BookingForm';

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/book" element={<BookingForm />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
