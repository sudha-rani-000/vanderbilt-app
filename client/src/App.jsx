import { createContext, useContext, useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { api } from './api.js';
import { useLang } from './i18n.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NewAssessment from './pages/NewAssessment.jsx';
import AssessmentDetail from './pages/AssessmentDetail.jsx';
import Users from './pages/Users.jsx';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export default function App() {
  const { t } = useLang();
  const [user, setUser] = useState(undefined); // undefined = loading

  useEffect(() => { api.me().then((r) => setUser(r.user)).catch(() => setUser(null)); }, []);
  if (user === undefined) return <div className="p-8 text-center text-slate-500">{t('loading')}</div>;

  return (
    <AuthCtx.Provider value={{ user, setUser }}>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
        <Route element={user ? <Layout /> : <Navigate to="/login" replace />}>
          <Route index element={<Dashboard />} />
          <Route path="new" element={<NewAssessment />} />
          <Route path="assessments/:id" element={<AssessmentDetail />} />
          <Route path="users" element={user?.role === 'admin' ? <Users /> : <Navigate to="/" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthCtx.Provider>
  );
}
