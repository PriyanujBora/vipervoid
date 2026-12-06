import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { createMemoryRouter, RouterProvider } from 'react-router';
import WorkspaceProvider from './context/WorkspaceProvider';
import ThemeProvider from './context/ThemeProvider';
import ToastProvider from './context/ToastProvider';
import useTheme from './hooks/useTheme';
import { listenToHost, toHost } from './bridge';
import BillsPage from './pages/BillsPage';
import NewBillPage from './pages/NewBillPage';
import BillEditorPage from './pages/BillEditorPage';
import BillPage from './pages/BillPage';
import TemplatesPage from './pages/TemplatesPage';
import DesignerPage from './pages/DesignerPage';
import CustomersPage from './pages/CustomersPage';
import SettingsPage from './pages/SettingsPage';
import NotFoundPage from './pages/NotFoundPage';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/jetbrains-mono';
import './index.css';

const router = createMemoryRouter([
  { path: '/', element: <BillsPage /> },
  { path: '/bills/new', element: <NewBillPage /> },
  { path: '/bills/new/:templateId', element: <BillEditorPage /> },
  { path: '/bills/:id', element: <BillPage /> },
  { path: '/bills/:id/edit', element: <BillEditorPage /> },
  { path: '/templates', element: <TemplatesPage /> },
  { path: '/templates/:id/edit', element: <DesignerPage /> },
  { path: '/customers', element: <CustomersPage /> },
  { path: '/settings', element: <SettingsPage /> },
  { path: '*', element: <NotFoundPage /> },
]);

function HostBridge() {
  const { setMode } = useTheme();
  useEffect(() => {
    const stop = listenToHost(({ files, theme }) => {
      if (theme === 'light' || theme === 'dark') setMode(theme);
      if (!Array.isArray(files) || !files.length) return;
      const logo = files.find(file => file instanceof File && /^image\/(?:png|jpeg|webp|gif)$/.test(file.type));
      if (!logo) {
        toHost('error', { message: 'Open an image to use as your business logo.' });
        return;
      }
      router.navigate('/settings', { state: { logo } });
    });
    toHost('ready');
    return stop;
  }, [setMode]);
  return null;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <WorkspaceProvider>
        <ToastProvider>
          <HostBridge />
          <RouterProvider router={router} />
        </ToastProvider>
      </WorkspaceProvider>
    </ThemeProvider>
  </StrictMode>
);
