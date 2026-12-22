import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { ApiError } from './api/client';
import { App } from './App';
import { SessionProvider } from './session';
import './styles.css';

const clearExpiredSession = (error: unknown): void => {
  if (error instanceof ApiError && error.status === 401) {
    queryClient.setQueryData(['session'], null);
  }
};

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: clearExpiredSession }),
  mutationCache: new MutationCache({ onError: clearExpiredSession }),
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});

// shadcn/ui themes through a `.dark` class; follow the system preference.
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
const applyTheme = (): void => {
  document.documentElement.classList.toggle('dark', prefersDark.matches);
};
applyTheme();
prefersDark.addEventListener('change', applyTheme);

// A data router, because React Router can hold a navigation (the editor's
// unsaved-changes guard) only under one. A single catch-all route renders the
// app, which keeps declaring its own routes with <Routes> exactly as before.
const router = createBrowserRouter([
  {
    path: '*',
    element: (
      <SessionProvider>
        <App />
      </SessionProvider>
    ),
  },
]);

const container = document.getElementById('root');
if (!container) {
  throw new Error('Missing #root element');
}

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
