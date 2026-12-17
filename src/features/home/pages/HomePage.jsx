import { useEffect } from 'react';
import Hero from '@/features/home/components/Hero';
import TrustStrip from '@/features/home/components/TrustStrip';
import Brands from '@/features/home/components/Brands';
import Reviews from '@/features/home/components/Reviews';
import ActivityBanner from '@/features/home/components/ActivityBanner';
import Products from '@/features/catalog/components/Products';
import DiscoverStrip from '@/features/home/components/DiscoverStrip';
import { useHeroCategories } from '@/features/home/context/useHeroCategories';
import '@/features/home/pages/HomePage.css';

function HomePage() {
  const { setFullHero } = useHeroCategories();

  useEffect(() => {
    setFullHero(true);
  }, [setFullHero]);

  return (
    <div className="home-page">
      <Hero />
      <TrustStrip />
      <Brands />
      <Reviews />
      <ActivityBanner />
      <Products />
      <DiscoverStrip />
    </div>
  );
}

export default HomePage;
