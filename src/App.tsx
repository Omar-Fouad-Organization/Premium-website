import { useState, useEffect } from "react";
import VisitorTicket from "./pages/VisitorTicket";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { SEOProvider } from "@/contexts/SEOContext";
import ErrorBoundary from "@/components/ErrorBoundary";
import AdminRedirect from "@/components/AdminRedirect";
import AdminTest from "@/components/AdminTest";
import LoadingPage from "@/components/LoadingPage";
import PublicCmsBranding from "@/components/PublicCmsBranding";
import FaviconLoader from "@/components/FaviconLoader";
import PremiumIndex from "./pages/PremiumIndex";
import PremiumAbout from "./pages/PremiumAbout";
import PremiumExhibitors from "./pages/PremiumExhibitors";
import PremiumSponsors from "./pages/PremiumSponsors";
import PremiumSectors from "./pages/PremiumSectors";
import PremiumContent from "./pages/PremiumContent";
import PremiumBlog from "./pages/PremiumBlog";
import BlogDetail from "./pages/BlogDetail";
import PremiumVisitors from "./pages/PremiumVisitors";
import PremiumRegistration from "./pages/PremiumRegistration";
import ParticipantPortal from "./pages/ParticipantPortal";
import PremiumContact from "./pages/PremiumContact";
import AdminLogin from "./pages/admin/Login";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminSettings from "./pages/admin/Settings";
import AdminLocation from "./pages/admin/Location";
import AdminSEO from "./pages/admin/SEO";
import AdminLogo from "./pages/admin/Logo";
import AdminDesign from "./pages/admin/Design";
import AdminContent from "./pages/admin/Content";
import AdminPhotos from "./pages/admin/Photos";
import AdminPackages from "./pages/admin/Packages";
import AdminFAQs from "./pages/admin/FAQs";
import AdminSubmissions from "./pages/admin/Submissions";
import AdminUsers from "./pages/admin/Users";
import AdminLanguage from "./pages/admin/Language";
import AdminBlogs from "./pages/admin/Blogs";
import AdminPartners from "./pages/admin/Partners";
import PhotoTest from "./pages/PhotoTest";
import NotFound from "./pages/NotFound";
import { isLocalDemoAvailable } from "@/lib/localDemo";

const queryClient = new QueryClient();

const App = () => {
  const [isLoading, setIsLoading] = useState(true);

  const handleLoadingComplete = () => {
    setIsLoading(false);
  };

  // Isolated preview: never mount authentication or live-data providers.
  if (isLocalDemoAvailable() && window.location.hash === "#/admin/demo") {
    return <HashRouter><Routes><Route path="/admin/demo" element={<AdminDashboard demo />} /><Route path="*" element={<Navigate to="/admin/login" replace />} /></Routes></HashRouter>;
  }

  if (isLoading) {
    return <LoadingPage onLoadingComplete={handleLoadingComplete} />;
  }

  return (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageProvider>
          <SEOProvider>
            <TooltipProvider>
        <FaviconLoader />
        <PublicCmsBranding />
        <Toaster />
        <Sonner />
        <HashRouter>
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
        </HashRouter>
        </TooltipProvider>
        </SEOProvider>
      </LanguageProvider>
    </AuthProvider>
  </QueryClientProvider>
  </ErrorBoundary>
  );
};

export default App;
