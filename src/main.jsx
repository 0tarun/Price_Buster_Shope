import { createRoot } from 'react-dom/client';
import '@/styles/base.css';
import App from '@/app/App.jsx';
import AppProviders from '@/app/providers';

createRoot(document.getElementById('root')).render(
  <AppProviders>
    <App />
  </AppProviders>,
);
