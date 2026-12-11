import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import './App.css';
import { AppLayout } from './components/AppLayout';
import { DocumentDetailsPage } from './pages/DocumentDetailsPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { MetricsPage } from './pages/MetricsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ReviewPage } from './pages/ReviewPage';
import { UploadPage } from './pages/UploadPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate replace to="/documents" />} />
        <Route path="documents" element={<DocumentsPage />} />
        <Route path="documents/:id/review" element={<ReviewPage />} />
        <Route path="documents/:id" element={<DocumentDetailsPage />} />
        <Route path="upload" element={<UploadPage />} />
        <Route path="metrics" element={<MetricsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
