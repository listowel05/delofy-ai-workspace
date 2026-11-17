import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Register from './pages/Register';
import Login from './pages/Login';
import Workspace from './pages/Workspace'; // 
import SharedChat from "./pages/SharedChat";
import LearnMore from './pages/LearnMore'; //

const App: React.FC = () => {
  return (
    <Router>
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/workspace" element={<Workspace />} />
        <Route path="/learn-more" element={<LearnMore />} /> {/* <--- NEW ROUTE */}
        <Route path="/share/:id" element={<SharedChat />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
};

export default App;