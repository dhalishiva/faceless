import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import '@fontsource-variable/rubik/index.css';
import '@fontsource/montserrat/900.css';
import '@fontsource/anton/400.css';
import '@fontsource/bangers/400.css';
import '@/styles/global.css';
import { router } from '@/app/router';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');
createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
