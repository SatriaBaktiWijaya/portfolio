import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation, type Location } from 'react-router-dom';
import { LangProvider, useLang } from '@/context/LangContext';
import { ContactModalProvider } from '@/components/layout/ContactModal';
import { PageTransitionProvider } from '@/components/layout/PixelPageTransition';
import { PageTransitionStage } from '@/components/layout/PageTransition';
import { SmoothScroll } from '@/components/layout/SmoothScroll';
import { InitialPreloader } from '@/components/layout/InitialPreloader';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { HighlighterBar } from '@/components/craft/HighlighterBar';
import { HomePage } from '@/pages/HomePage';
import { ProjectDetailPage } from '@/pages/ProjectDetailPage';
import { AboutPage } from '@/pages/AboutPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { getProjectBySlug } from '@/data/projects';

function RouteDocumentTitle() {
  const { pathname } = useLocation();
  const { lang } = useLang();

  useEffect(() => {
    document.documentElement.lang = lang;

    if (pathname === '/') {
      document.title = 'Satria · Web Developer';
      return;
    }

    if (pathname === '/about') {
      document.title = lang === 'id' ? 'Tentang · Satria' : 'About · Satria';
      return;
    }

    if (pathname.startsWith('/work/')) {
      const slug = pathname.slice('/work/'.length);
      const project = getProjectBySlug(slug);
      document.title = project ? `${project.title} · Satria` : 'Work · Satria';
      return;
    }

    document.title = '404 · Satria';
  }, [pathname, lang]);

  return null;
}

function renderRouteCard(routeLocation: Location) {
  return (
    <div className="min-h-screen flex flex-col flex-1 bg-[var(--bg-page)]">
      <main id="main-content" tabIndex={-1} className="relative flex-1 outline-none">
        <Routes location={routeLocation}>
          <Route path="/" element={<HomePage />} />
          <Route path="/work/:slug" element={<ProjectDetailPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <LangProvider>
        <ContactModalProvider>
          <PageTransitionProvider>
            <RouteDocumentTitle />
            <SmoothScroll />
            <InitialPreloader />
            <div className="min-h-screen flex flex-col text-[var(--ink)]">
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-full focus:bg-[#0b0d10] focus:px-4 focus:text-sm focus:font-medium focus:text-white focus:shadow-lg"
              >
                Skip to content
              </a>
              <Navbar />
              <PageTransitionStage renderRoute={renderRouteCard} />
              <HighlighterBar />
            </div>
          </PageTransitionProvider>
        </ContactModalProvider>
      </LangProvider>
    </BrowserRouter>
  );
}

export default App;
