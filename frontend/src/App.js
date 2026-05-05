import React from 'react';
import { Routes, Route } from 'react-router-dom';

import Home from './Home';
import Login from './Login';
import Register from './Register';
import SearchResults from './SearchResults';
import SeatSelection from './SeatSelection';
import PassengerDetails from './PassengerDetails';
import BookingConfirmation from './BookingConfirmation';
import { AuthProvider } from './AuthContext';
import Navbar from './Navbar';

import { ToastProvider } from './ToastContext';

export default function App() {
  return (
  <AuthProvider>
    <ToastProvider>
    <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/search" element={<SearchResults />} />
        <Route path="/seats/:scheduleId" element={<SeatSelection />} />
        <Route path="/passenger-details" element={<PassengerDetails />} />
        <Route path="/confirmation" element={<BookingConfirmation />} />
      </Routes>
      </ToastProvider>
</AuthProvider>
  );
}