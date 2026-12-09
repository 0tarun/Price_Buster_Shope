import { StrictMode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { CartProvider } from '@/features/cart/context/CartContext';
import { AuthProvider } from '@/features/account/context/AuthContext';
import ErrorBoundary from '@/app/ErrorBoundary';
import queryClient from '@/lib/queryClient';

function AppProviders({ children }) {
  return (
    <StrictMode>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <CartProvider>
              <AuthProvider>{children}</AuthProvider>
            </CartProvider>
          </BrowserRouter>
        </QueryClientProvider>
      </ErrorBoundary>
    </StrictMode>
  );
}

export default AppProviders;
