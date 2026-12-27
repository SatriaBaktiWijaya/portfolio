import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { LangProvider, useLang } from '@/context/LangContext';
import { InkProvider } from '@/context/InkContext';
import { ContactModalProvider } from '@/components/layout/ContactModal';
import { PageTransitionProvider, usePageTransitionState } from '@/components/layout/PixelPageTransition';
import { SmoothScroll } from '@/components/layout/SmoothScroll';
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
      document.title = 'Satria — Web Developer';
      return;
    }

    if (pathname === '/about') {
      document.title = lang === 'id' ? 'Tentang — Satria' : 'About — Satria';
      return;
    }

    if (pathname.startsWith('/work/')) {
      const slug = pathname.slice('/work/'.length);
      const project = getProjectBySlug(slug);
      document.title = project ? `${project.title} — Satria` : 'Work — Satria';
      return;
    }

    document.title = '404 — Satria';
  }, [pathname, lang]);

  return null;
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<HomePage />} />
        <Route path="/work/:slug" element={<ProjectDetailPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AnimatePresence>
  );
}

function FooterShell() {
  const { transitioning } = usePageTransitionState();
  return (
    <div
      className={`relative z-10 transition-opacity duration-200 ${
        transitioning ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <Footer />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <LangProvider>
        <InkProvider>
          <ContactModalProvider>
            <PageTransitionProvider>
              <RouteDocumentTitle />
              <SmoothScroll />
              <div className="min-h-screen flex flex-col text-[var(--ink)]">
                <Navbar />
                <main className="relative z-10 flex-1">
                  <AnimatedRoutes />
                </main>
                <FooterShell />
                <HighlighterBar />
              </div>
            </PageTransitionProvider>
          </ContactModalProvider>
        </InkProvider>
      </LangProvider>
    </BrowserRouter>
  );
}

export default App;
