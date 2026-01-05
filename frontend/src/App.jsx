import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// --- PAGES ---
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import DepartmentDetails from './pages/DepartmentDetails';
import ProgramDetails from './pages/ProgramDetails'; 
import PublicRegistration from './pages/PublicRegistration'; 

// --- AUTH GUARD ---
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));

  if (!token || !user) {
    return <Navigate to="/" replace />;
  }
  return children;
};

// --- MAIN APP COMPONENT ---
function App() {
  return (
    <Router>
      <Routes>
        
        {/* --- 1. PUBLIC ROUTES (Accessible by everyone) --- */}
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        
        {/* The Registration Page (Must be OUTSIDE ProtectedRoute) */}
        <Route path="/register/program/:id" element={<PublicRegistration />} />


        {/* --- 2. PROTECTED ROUTES (Login required) --- */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <AdminDashboard />
          </ProtectedRoute>
        } />
        
        <Route path="/departments/:id" element={
          <ProtectedRoute>
            <DepartmentDetails />
          </ProtectedRoute>
        } />

        <Route path="/programs/:id" element={
          <ProtectedRoute>
            <ProgramDetails />
          </ProtectedRoute>
        } />

        {/* --- 3. CATCH-ALL (Redirect to Login) --- */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </Router>
  );
}

export default App;