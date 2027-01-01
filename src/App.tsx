import ContactProvider from './components/enquiry/ContactProvider';
import { Route, Routes, useLocation } from 'react-router-dom';
import PageEffects from './components/layout/PageEffects';
import SiteHeader from './components/layout/SiteHeader';
import SiteFooter from './components/layout/SiteFooter';
import { Component, Suspense, type ReactNode } from 'react';
import StudioToolbar from './components/studio/StudioToolbar';
import StudioProvider from './components/studio/StudioProvider';
import Seo from './seo/Seo';
import { publicPageRoutes } from './routes';
import { reportBrowserError } from './components/studio/browserErrors';
import { useSiteContent } from './cms/content';

class RouteErrorBoundary extends Component<
  { children: ReactNode; path: string },
  { failed: boolean; path: string }
> {
  state = { failed: false, path: this.props.path };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  static getDerivedStateFromProps(
    { path }: { path: string },
    state: { path: string },
  ) {
    return path === state.path ? null : { failed: false, path };
  }

  componentDidCatch() {
    reportBrowserError('render');
  }

  render() {
    if (this.state.failed) {
      return (
        <main id="main-content" className="page-shell py-12" role="alert">
          <h1>This page couldn’t load</h1>
          <button
            className="primary-action mt-4"
            onClick={() => window.location.reload()}
          >
            Reload page
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const { pathname } = useLocation();
  const { preview, content } = useSiteContent();
  const packagesPage = /^\/packages(?:\/|$)/.test(pathname);
  const isConceptPreview =
    import.meta.env.DEV && pathname.startsWith('/__concepts/');
  return (
    <StudioProvider>
      <ContactProvider>
        <Seo />
        <div
          className={`public-workspace flex min-h-screen flex-col ${pathname === '/' ? 'is-home' : ''} ${isConceptPreview ? 'is-concept-preview' : ''}`}
          onClickCapture={
            preview || content?.release
              ? (event) => {
                  const anchor =
                    event.target instanceof Element &&
                    event.target.closest('a');
                  if (!anchor) return;
                  if (preview) {
                    event.preventDefault();
                    event.stopPropagation();
                  } else if (
                    anchor.origin === window.location.origin &&
                    anchor.pathname !== window.location.pathname &&
                    !anchor.target &&
                    !anchor.hasAttribute('download') &&
                    event.button === 0 &&
                    !event.metaKey &&
                    !event.ctrlKey &&
                    !event.shiftKey &&
                    !event.altKey
                  ) {
                    event.preventDefault();
                    window.location.assign(anchor.href);
                  }
                }
              : undefined
          }
        >
          {!isConceptPreview && <SiteHeader />}
          {!isConceptPreview && !packagesPage && !preview && <StudioToolbar />}
          <RouteErrorBoundary path={pathname}>
            <Suspense
              fallback={
                <main
                  id="main-content"
                  className="page-shell flex-1 py-12"
                  role="status"
                >
                  Loading page…
                </main>
              }
            >
              <Routes>
                {publicPageRoutes.map(({ path, element }) => (
                  <Route key={path} path={path} element={element} />
                ))}
              </Routes>
              {!isConceptPreview && <PageEffects />}
            </Suspense>
          </RouteErrorBoundary>
          {!isConceptPreview && <SiteFooter />}
        </div>
      </ContactProvider>
    </StudioProvider>
  );
}
