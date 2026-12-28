import { lazy } from 'react';
import { createBrowserRouter } from 'react-router';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { Layout } from '@/shared/components/Layout';
import { RouteError } from './RouteError';
import HomePage from '@/pages/HomePage';

const PrivacyPage = lazy(() => import('@/pages/PrivacyPage'));
const LicencesPage = lazy(() => import('@/pages/LicencesPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

export const router = createBrowserRouter([
  {
    element: <ErrorBoundary><Layout /></ErrorBoundary>,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'privacy', element: <PrivacyPage /> },
      { path: 'licences', element: <LicencesPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
