import { BrowserRouter } from 'react-router-dom';
import { AppProviders } from './providers/AppProviders';
import { AppRouter } from './router/AppRouter';
import { ToastProvider } from '@components/feedback/Toast';

export default function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <AppRouter />
        <ToastProvider />
      </BrowserRouter>
    </AppProviders>
  );
}
