import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import Dashboard from './pages/Dashboard';
import EcartForm from './pages/EcartForm';
import Ecarts from './pages/Ecarts';
import Export from './pages/Export';
import MachineDetail from './pages/MachineDetail';
import Machines from './pages/Machines';
import Settings from './pages/Settings';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="ecarts" element={<Ecarts />} />
          <Route path="ecart/nouveau" element={<EcartForm key="new" />} />
          <Route path="ecart/:id" element={<EcartForm />} />
          <Route path="machines" element={<Machines />} />
          <Route path="machines/:id" element={<MachineDetail />} />
          <Route path="export" element={<Export />} />
          <Route path="parametres" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
