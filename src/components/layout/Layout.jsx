import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Footer from '@/components/layout/Footer';
import Header from '@/components/layout/Header';
import ScrollToTop from '@/app/ScrollToTop';
import { useCart } from '@/features/cart/context/useCart';
import { HeroCategoryProvider } from '@/features/home/context/HeroCategoryContext.jsx';

function Layout() {
  const { pathname } = useLocation();
  const { toast } = useCart();
  const isAccountArea = pathname.startsWith('/account') || pathname === '/login';

  useEffect(() => {
    if (isAccountArea) return;

    const titles = {
      '/': 'Price Buster Shop',
      '/blog': 'The Journal · Price Buster Shop',
      '/cart': 'Your bag · Price Buster Shop',
      '/sale': 'Winter sale · Price Buster Shop',
      '/new': 'New arrivals · Price Buster Shop',
      '/deals': "Today's deals · Price Buster Shop",
      '/help': 'Help & support · Price Buster Shop',
      '/search': 'Search · Price Buster Shop',
    };
    const title = titles[pathname]
      || (pathname.startsWith('/product/') ? 'Product details · Price Buster Shop' : null)
      || (pathname.startsWith('/c/') ? 'Shop by category · Price Buster Shop' : null)
      || 'Price Buster Shop';
    document.title = title;
  }, [isAccountArea, pathname]);

  return (
    <HeroCategoryProvider>
      <div className="app-shell">
        <ScrollToTop />
        <Header />
        <main id="main" className={isAccountArea ? 'layout__main layout__main--fluid' : 'page-shell'}>
          <Suspense fallback={<div className="page-loader-wrap"><div className="page-loader">Loading…</div></div>}>
            <Outlet />
          </Suspense>
        </main>
        <Footer />
        {toast ? <div className="toast" role="status" aria-live="polite">{toast}</div> : null}
      </div>
    </HeroCategoryProvider>
  );
}

export default Layout;
