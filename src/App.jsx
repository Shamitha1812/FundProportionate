import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Console from './console/Console.jsx';
import UpiApp from './upi/UpiApp.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Console />} />
        <Route path="/upi/*" element={<UpiApp />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
