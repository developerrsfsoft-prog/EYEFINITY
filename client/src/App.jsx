import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import { prewarmFaceLandmarker } from './utils/faceLandmarkerPool';

// Code-split route chunks for optimal performance
const CatalogPage = lazy(() => import('./pages/CatalogPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const LensWizardPage = lazy(() => import('./pages/LensWizardPage'));
const LensReplacementPage = lazy(() => import('./pages/LensReplacementPage'));
const VirtualTryOnPage = lazy(() => import('./pages/VirtualTryOnPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));

const LensGuidesHub = lazy(() =>
  import('./pages/LensGuidesPage').then((m) => ({ default: m.LensGuidesHub }))
);
const SpecificLensGuidePage = lazy(() =>
  import('./pages/LensGuidesPage').then((m) => ({ default: m.SpecificLensGuidePage }))
);
const FrameSizeGuidePage = lazy(() =>
  import('./pages/LensGuidesPage').then((m) => ({ default: m.FrameSizeGuidePage }))
);

const OurStoryPage = lazy(() =>
  import('./pages/StaticPages').then((m) => ({ default: m.OurStoryPage }))
);
const ContactPage = lazy(() =>
  import('./pages/StaticPages').then((m) => ({ default: m.ContactPage }))
);
const WishlistPage = lazy(() =>
  import('./pages/StaticPages').then((m) => ({ default: m.WishlistPage }))
);
const LegalPolicyPage = lazy(() =>
  import('./pages/StaticPages').then((m) => ({ default: m.LegalPolicyPage }))
);

const CartPage = lazy(() =>
  import('./pages/CartCheckoutPages').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CartCheckoutPages').then((m) => ({ default: m.CheckoutPage }))
);
const OrderConfirmationPage = lazy(() =>
  import('./pages/CartCheckoutPages').then((m) => ({ default: m.OrderConfirmationPage }))
);

const LoginPage = lazy(() =>
  import('./pages/AuthAccountPages').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/AuthAccountPages').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/AuthAccountPages').then((m) => ({ default: m.ForgotPasswordPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AuthAccountPages').then((m) => ({ default: m.AccountPage }))
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PageFallback() {
  return (
    <div className="container section" style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
      Loading EYEFINITY...
    </div>
  );
}

export default function App() {
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin')) {
      prewarmFaceLandmarker('IMAGE');
    }
  }, []);

  return (
    <BrowserRouter>
      <AppProvider>
        <ScrollToTop />
        <Layout>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route
                path="/shop"
                element={<CatalogPage presetType="eyeglasses" pageTitle="All Eyeglasses" eyebrow="EYEFINITY EYEGLASSES COLLECTION" />}
              />
              <Route
                path="/eyeglasses"
                element={
                  <CatalogPage
                    presetType="eyeglasses"
                    pageTitle="All Eyeglasses"
                    eyebrow="CANADIAN OPTICAL COLLECTION"
                  />
                }
              />
              <Route path="/sunglasses" element={<Navigate to="/eyeglasses" replace />} />
              <Route path="/product/:slug" element={<ProductDetailPage />} />
              <Route path="/lenses" element={<LensWizardPage />} />
              <Route path="/lens-replacement" element={<Navigate to="/eyeglasses" replace />} />
              <Route path="/lens-guides" element={<LensGuidesHub />} />
              <Route path="/lens-guides/single-vision" element={<SpecificLensGuidePage guideKey="single-vision" />} />
              <Route path="/lens-guides/progressive" element={<SpecificLensGuidePage guideKey="progressive" />} />
              <Route path="/lens-guides/blue-light" element={<SpecificLensGuidePage guideKey="blue-light" />} />
              <Route path="/lens-guides/photochromic" element={<SpecificLensGuidePage guideKey="photochromic" />} />
              <Route path="/frame-size-guide" element={<FrameSizeGuidePage />} />
              <Route path="/virtual-try-on" element={<VirtualTryOnPage />} />
              <Route path="/our-story" element={<OurStoryPage />} />
              <Route path="/about" element={<Navigate to="/our-story" replace />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/privacy-policy" element={<LegalPolicyPage type="privacy" />} />
              <Route path="/terms" element={<LegalPolicyPage type="terms" />} />
              <Route path="/shipping-returns" element={<LegalPolicyPage type="shipping" />} />
              <Route path="/admin/*" element={<AdminDashboardPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </Layout>
      </AppProvider>
    </BrowserRouter>
  );
}
