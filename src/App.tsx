import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { captureRefFromUrl } from "@/lib/affiliate";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { ThemeProvider } from "@/components/theme-provider";
import { I18nProvider } from "@/contexts/I18nContext";
import { CartProvider } from "@/contexts/CartContext";
import Shell from "@/components/Shell";
import Inspiration from "@/components/sections/Inspiration";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import CollectionPage from "./pages/CollectionPage";
import CollectionsPage from "./pages/CollectionsPage";
import RoomPage from "./pages/RoomPage";
import ProductPage from "./pages/ProductPage";
import CheckoutPage from "./pages/CheckoutPage";
import OrderConfirmed from "./pages/OrderConfirmed";
import OrderTracking from "./pages/OrderTracking";
import CustomPoster from "./pages/CustomPoster";
import ShopPage from "./pages/ShopPage";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import NoIndex from "@/components/NoIndex";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import TermsPage from "./pages/TermsPage";
import RefundPolicyPage from "./pages/RefundPolicyPage";


// Private consoles are downloaded only by the people who open them.
const OwnerAdmin = lazy(() => import("./pages/OwnerAdmin"));
const AffiliateDashboard = lazy(() => import("./pages/AffiliateDashboard"));

const queryClient = new QueryClient();

const InspirationPage = () => (
  <Shell>
    <div className="pt-6"><Inspiration /></div>
  </Shell>
);

// Runs once when the app first loads — catches ?ref=CODE no matter which page
// the customer actually lands on (most commonly a shared product link), not
// just the homepage.
captureRefFromUrl();

const App = () => (
  <HelmetProvider>
    <ThemeProvider defaultTheme="dark">
      <I18nProvider>
        <CartProvider>
          <QueryClientProvider client={queryClient}>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <Suspense fallback={<div className="min-h-screen bg-[#0B0B0B]" />}>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/shop" element={<ShopPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/inspiration" element={<InspirationPage />} />
                  <Route path="/collections" element={<CollectionsPage />} />
                  <Route path="/collections/:handle" element={<CollectionPage />} />
                  <Route path="/rooms/:name" element={<RoomPage />} />
                  <Route path="/products/:handle" element={<ProductPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/order-confirmed/:id" element={<OrderConfirmed />} />
                  <Route path="/adminsofpitsiky" element={<><NoIndex /><OwnerAdmin portal="admin" /></>} />
                  <Route path="/theownerofpts1" element={<><NoIndex /><OwnerAdmin portal="owner" /></>} />

                  <Route path="/track" element={<><NoIndex /><OrderTracking /></>} />
                  <Route path="/custom" element={<CustomPoster />} />
                  <Route path="/custom-poster" element={<CustomPoster />} />
                  <Route path="/aff" element={<><NoIndex /><AffiliateDashboard /></>} />
                  <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                  <Route path="/terms-of-service" element={<TermsPage />} />
                  <Route path="/refund-policy" element={<RefundPolicyPage />} />

                  <Route path="*" element={<><NoIndex /><NotFound /></>} />
                </Routes>
                </Suspense>
              </BrowserRouter>
            </TooltipProvider>
          </QueryClientProvider>
        </CartProvider>
      </I18nProvider>
    </ThemeProvider>
  </HelmetProvider>
);

export default App;
 
