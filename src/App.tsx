import { lazy, Suspense } from "react";
const VisitorTicket = lazy(() => import('./pages/VisitorTicket'));
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { SEOProvider } from "@/contexts/SEOContext";
import ErrorBoundary from "@/components/ErrorBoundary";
import AdminRedirect from "@/components/AdminRedirect";
import PublicTrackingBoundary from '@/components/PublicTrackingBoundary';
import PublicCmsBranding from "@/components/PublicCmsBranding";
import FaviconLoader from "@/components/FaviconLoader";
import PremiumIndex from "./pages/PremiumIndex";
const PremiumAbout = lazy(() => import('./pages/PremiumAbout'));
const PremiumExhibitors = lazy(() => import('./pages/PremiumExhibitors'));
const PremiumSponsors = lazy(() => import('./pages/PremiumSponsors'));
const PremiumSectors = lazy(() => import('./pages/PremiumSectors'));
const PremiumContent = lazy(() => import('./pages/PremiumContent'));
const PremiumBlog = lazy(() => import('./pages/PremiumBlog'));
const BlogDetail = lazy(() => import('./pages/BlogDetail'));
const PremiumVisitors = lazy(() => import('./pages/PremiumVisitors'));
const PremiumRegistration = lazy(() => import('./pages/PremiumRegistration'));
const ParticipantPortal = lazy(() => import('./pages/ParticipantPortal'));
const PremiumContact = lazy(() => import('./pages/PremiumContact'));
const AdminLogin = lazy(() => import('./pages/admin/Login'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminSettings = lazy(() => import('./pages/admin/Settings'));
const AdminLocation = lazy(() => import('./pages/admin/Location'));
const AdminSEO = lazy(() => import('./pages/admin/SEO'));
const AdminLogo = lazy(() => import('./pages/admin/Logo'));
const AdminDesign = lazy(() => import('./pages/admin/Design'));
const AdminContent = lazy(() => import('./pages/admin/Content'));
const AdminPhotos = lazy(() => import('./pages/admin/Photos'));
const AdminPackages = lazy(() => import('./pages/admin/Packages'));
const AdminFAQs = lazy(() => import('./pages/admin/FAQs'));
const AdminSubmissions = lazy(() => import('./pages/admin/Submissions'));
const AdminUsers = lazy(() => import('./pages/admin/Users'));
const AdminLanguage = lazy(() => import('./pages/admin/Language'));
const AdminBlogs = lazy(() => import('./pages/admin/Blogs'));
const AdminPartners = lazy(() => import('./pages/admin/Partners'));
const PhotoTest = lazy(() => import('./pages/PhotoTest'));
const NotFound = lazy(() => import('./pages/NotFound'));
import { isLocalDemoAvailable } from "@/lib/localDemo";

const queryClient = new QueryClient();

const App = () => {
  // Isolated preview: never mount authentication or live-data providers.
  if (isLocalDemoAvailable() && window.location.pathname === "/admin/demo") {
    return <BrowserRouter><Suspense fallback={null}><Routes><Route path="/admin/demo" element={<AdminDashboard demo />} /><Route path="*" element={<Navigate to="/admin/login" replace />} /></Routes></Suspense></BrowserRouter>;
  }

  return (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageProvider>
          <SEOProvider>
            <TooltipProvider>
        <BrowserRouter>
        <PublicTrackingBoundary>
        <FaviconLoader />
        <PublicCmsBranding />
        <Toaster />
        <Sonner />
        <Suspense fallback={<div role="status" className="min-h-screen flex items-center justify-center">Loading…</div>}>
          <Routes>
            {/* Public Routes */}
            <Route path="/portal/*" element={<ParticipantPortal />} />
            <Route path="/" element={<PremiumIndex />} />
            <Route path="/about" element={<PremiumAbout />} />
            <Route path="/exhibitors" element={<PremiumExhibitors />} />
            <Route path="/sponsors" element={<PremiumSponsors />} />
            <Route path="/sectors" element={<PremiumSectors />} />
            <Route path="/content" element={<PremiumContent />} />
            <Route path="/blog" element={<PremiumBlog />} />
            <Route path="/blog/:slug" element={<BlogDetail />} />
            <Route path="/visitors" element={<PremiumVisitors />} />
            <Route path="/register/buyer" element={<PremiumRegistration kind="buyer"/>}/>
            <Route path="/register/visitor" element={<PremiumRegistration kind="visitor"/>}/>
            <Route path="/registration-status" element={<PremiumRegistration kind="status"/>}/>
            <Route path="/visitor-ticket" element={<VisitorTicket/>}/>
            <Route path="/contact" element={<PremiumContact />} />

            {/* Admin Routes */}
            <Route path="/admin" element={<AdminRedirect />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
            <Route path="/admin/location" element={<AdminLocation />} />
            <Route path="/admin/seo" element={<AdminSEO />} />
            <Route path="/admin/logo" element={<AdminLogo />} />
            <Route path="/admin/design" element={<AdminDesign />} />
            <Route path="/admin/content" element={<AdminContent />} />
            <Route path="/admin/photos" element={<AdminPhotos />} />
            <Route path="/admin/packages" element={<AdminPackages />} />
            <Route path="/admin/faqs" element={<AdminFAQs />} />
            <Route path="/admin/submissions" element={<AdminSubmissions />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/language" element={<AdminLanguage />} />
            <Route path="/admin/blogs" element={<AdminBlogs />} />
            <Route path="/admin/partners" element={<AdminPartners />} />

            {/* Test Routes */}
            <Route path="/photo-test" element={<PhotoTest />} />

            {/* Admin redirects for common paths */}
            <Route path="/admin/" element={<Navigate to="/admin/login" replace />} />
            <Route path="/dashboard" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/login" element={<Navigate to="/admin/login" replace />} />

            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        </PublicTrackingBoundary>
        </BrowserRouter>
        </TooltipProvider>
        </SEOProvider>
      </LanguageProvider>
    </AuthProvider>
  </QueryClientProvider>
  </ErrorBoundary>
  );
};

export default App;
