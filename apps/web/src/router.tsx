import { createBrowserRouter, Navigate, type RouteObject, useParams } from 'react-router';
import { HomePage } from './features/home/HomePage';
import { PublicLayout } from './features/layout/PublicLayout';
import { LibraryPage } from './features/library/LibraryPage';
import { MapPage } from './features/map/MapPage';
import { PositionPage } from './features/positions/PositionPage';
import { TechniquePage } from './features/techniques/TechniquePage';
import { isolateAdmin } from './lib/admin-isolation';
import { AboutPage } from './pages/about';
import { NotFoundPage, RouteErrorPage } from './pages/errors';
import { LegalNoticePage } from './pages/legal-notice';
import { PrivacyPage } from './pages/privacy';
import { TermsPage } from './pages/terms';

// Keyed by slug so TechniquePage local state (current step...) resets when the technique changes.
function KeyedTechniquePage() {
  const { slug } = useParams();
  return <TechniquePage key={slug} />;
}

// Dev-only pose preview and video capture (`pnpm pose:render`, `pnpm video:render`). `import.meta.env.DEV` is a build-time
// constant: the route and its lazy chunk do not exist in the production bundle.
const devRoutes = import.meta.env.DEV
  ? [
      {
        path: '/dev/pose-preview',
        lazy: async () => ({
          Component: (await import('./features/dev/PosePreviewPage')).PosePreviewPage,
        }),
      },
      {
        path: '/dev/video-capture',
        lazy: async () => ({
          Component: (await import('./features/dev/VideoCapturePage')).VideoCapturePage,
        }),
      },
    ]
  : [];

// The deployed site (VITE_DATA_SOURCE=static, ADR 0006 D1) has no admin: the build-time constant
// lets the bundler drop the routes and their lazy chunks, so no admin code reaches dist/.
const withAdmin = import.meta.env.VITE_DATA_SOURCE !== 'static';

// The admin is lazy-loaded: the editor and its 3D tools never weigh on the public bundle.
const adminRoutes: RouteObject[] = withAdmin
  ? [
      {
        path: '/admin/login',
        lazy: async () => ({
          Component: (await import('./features/admin/auth/LoginPage')).LoginPage,
        }),
      },
      {
        path: '/admin',
        lazy: async () => ({
          Component: (await import('./features/admin/auth/RequireAdmin')).RequireAdmin,
        }),
        children: [
          {
            lazy: async () => ({
              Component: (await import('./features/admin/AdminLayout')).AdminLayout,
            }),
            children: [
              { index: true, element: <Navigate to="/admin/techniques" replace /> },
              {
                path: 'techniques',
                lazy: async () => ({
                  Component: (await import('./features/admin/techniques/AdminTechniqueListPage'))
                    .AdminTechniqueListPage,
                }),
              },
              {
                path: 'techniques/:id',
                lazy: async () => ({
                  Component: (await import('./features/admin/editor/TechniqueEditorPage'))
                    .TechniqueEditorPage,
                }),
              },
            ],
          },
        ],
      },
    ]
  : [];

export const router = createBrowserRouter([
  {
    // Public pages share the dark shell; the pathless child keeps the shell around route errors.
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        errorElement: <RouteErrorPage />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'bibliotheque', element: <LibraryPage /> },
          { path: 'techniques/:slug', element: <KeyedTechniquePage /> },
          { path: 'positions/:slug', element: <PositionPage /> },
          { path: 'carte', element: <MapPage /> },
          { path: 'a-propos', element: <AboutPage /> },
          { path: 'mentions-legales', element: <LegalNoticePage /> },
          { path: 'confidentialite', element: <PrivacyPage /> },
          { path: 'conditions', element: <TermsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
  ...devRoutes,
  ...adminRoutes,
]);

// Entering /admin from a public page is a full page load: the AdSense script never shares a
// document with the admin (lib/admin-isolation.ts).
isolateAdmin(
  router,
  (url) => window.location.assign(url),
  window.location.pathname,
  window.location.origin,
);
