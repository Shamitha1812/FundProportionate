import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Console from './console/Console.jsx';
import PhoneHome from './phone/PhoneHome.jsx';
import JudgePay from './pay/JudgePay.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Console />} />
        <Route path="/phone" element={<PhoneHome />} />
        <Route path="/pay/:token" element={<JudgePay />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
