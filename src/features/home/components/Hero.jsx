import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import CloudImage from '@/components/ui/CloudImage';
import DepartmentNavigation from '@/features/home/components/DepartmentNavigation';
import { useCategoryTree } from '@/features/catalog/hooks/useCategoryTree';
import { getHomepageSettings } from '@/services/catalogApi';
import { useHeroCategories } from '@/features/home/context/useHeroCategories';
import '@/features/home/components/Hero.css';

const Hero = () => {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [now, setNow] = useState(null);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const homepageQuery = useQuery({
    queryKey: ['homepage-settings'],
    queryFn: ({ signal }) => getHomepageSettings({ signal }),
  });
  const departmentQuery = useCategoryTree();
  const { fullHero } = useHeroCategories();
  const slides = (homepageQuery.data?.heroSlides || []).filter((item) => item?.image);
  const sideBanner = homepageQuery.data?.sideBanner?.image ? homepageQuery.data.sideBanner : null;

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = (event) => setReducedMotion(event.matches);
    motionPreference.addEventListener('change', updatePreference);
    return () => motionPreference.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    const expiresAt = Date.parse(sideBanner?.endTime || '');
    if (!Number.isFinite(expiresAt)) return undefined;
    if (expiresAt <= Date.now()) return undefined;

    const timer = window.setInterval(() => {
      const timestamp = Date.now();
      setNow(timestamp);
      if (timestamp >= expiresAt) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sideBanner?.endTime]);

  useEffect(() => {
    if (paused || reducedMotion || slides.length < 2) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setCurrent((index) => (index + 1) % slides.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [paused, reducedMotion, slides.length]);

  const activeIndex = slides.length ? current % slides.length : 0;
  const slide = slides[activeIndex];
  const slideLines = slide?.title.split('\n') || [];
  const goToSlide = (nextIndex) => setCurrent(nextIndex);
  const heroClass = `hero-grid${slide ? ' hero-grid--main' : ''}${sideBanner ? ' hero-grid--side' : ''}${fullHero ? ' hero-grid--full-hero' : ''}`;
  const offerEnd = Date.parse(sideBanner?.endTime || '');
  const offerSeconds = now === null ? 0 : Math.max(0, Math.floor((offerEnd - now) / 1000));
  const showOfferTimer = now !== null && Number.isFinite(offerEnd) && offerSeconds > 0;
  const offerTime = [
    Math.floor(offerSeconds / 3600),
    Math.floor((offerSeconds % 3600) / 60),
    offerSeconds % 60,
  ].map((value) => String(value).padStart(2, '0')).join(' : ');

  return (
    <section className={heroClass}>
      <DepartmentNavigation
        tree={departmentQuery.data?.tree || []}
        isLoading={departmentQuery.isPending}
        error={departmentQuery.error?.message}
        onRetry={departmentQuery.refetch}
      />

      {slide ? (
        <div
          className="hero__banner"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
          }}
        >
          <div className="hero__banner-copy">
            <div className="hero__eyebrow">{slide.eyebrow}</div>
            <h1>
              {slideLines.map((line, index) => (
                <span key={`${line}-${index}`}>
                  {line}
                  {index < slideLines.length - 1 ? <br /> : null}
                </span>
              ))}
            </h1>
            <p>{slide.subtitle}</p>
            {slide.productId ? (
              <Link to={`/product/${slide.productId}`} className="primary-button hero__cta">
                <span>{slide.buttonLabel || 'Shop now'}</span>
                <ChevronRight size="0.875rem" strokeWidth={2} />
              </Link>
            ) : null}
            {slides.length > 1 ? (
              <>
                <div className="hero__slider-controls" aria-label="Hero slider controls">
                  <div className="hero__counter">{String(activeIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</div>
                  <button type="button" className="hero__slider-button" onClick={() => goToSlide((activeIndex - 1 + slides.length) % slides.length)} aria-label="Previous slide">
                    <ArrowLeft size="0.875rem" strokeWidth={2} />
                  </button>
                  <div className="hero__slider-dots">
                    {slides.map((item, index) => (
                      <button key={item.id || index} type="button" className={index === activeIndex ? 'hero__dot hero__dot--active' : 'hero__dot'} onClick={() => goToSlide(index)} aria-label={`Show slide ${index + 1}`} />
                    ))}
                  </div>
                  <button type="button" className="hero__slider-button" onClick={() => goToSlide((activeIndex + 1) % slides.length)} aria-label="Next slide">
                    <ArrowRight size="0.875rem" strokeWidth={2} />
                  </button>
                </div>
              </>
            ) : null}
          </div>
          <div className="hero__banner-image-wrap">
            <CloudImage
              publicId={slide.imagePublicId
                ? { publicId: slide.imagePublicId, cloudName: homepageQuery.data?.cloudName }
                : slide.image}
              alt={slide.eyebrow || slide.title}
              className="hero__banner-image"
              imageClassName="hero__banner-image"
              aspectRatio="auto"
              priority
            />
          </div>
        </div>
      ) : null}

      {sideBanner ? (
        <aside className="hero__deal-card">
          <CloudImage
            publicId={sideBanner.imagePublicId
              ? { publicId: sideBanner.imagePublicId, cloudName: homepageQuery.data?.cloudName }
              : sideBanner.image}
            alt={sideBanner.title}
            className="hero__deal-image"
            imageClassName="hero__deal-image"
            aspectRatio="auto"
          />
          <div className="hero__deal-content">
            <div className="hero__deal-label">{sideBanner.eyebrow}</div>
            <div className="hero__deal-info">
              <h3>{sideBanner.title}</h3>
              <p>{sideBanner.description}</p>
              <div className="hero__deal-price-row">
                <span className="hero__deal-price">৳ {Number(sideBanner.price).toLocaleString('en-BD')}</span>
                {Number(sideBanner.oldPrice) > 0 ? <span className="hero__deal-old-price">৳ {Number(sideBanner.oldPrice).toLocaleString('en-BD')}</span> : null}
              </div>
              {showOfferTimer ? (
                <div className="hero__deal-timer" aria-label="Special offer ends in">
                  <span className="hero__deal-timer-label">ENDS IN</span>
                  <span className="hero__deal-timer-value">{offerTime}</span>
                </div>
              ) : null}
              {sideBanner.productId ? (
                <Link to={`/product/${sideBanner.productId}`} className="primary-button hero__deal-button">
                  <span>{sideBanner.buttonLabel || 'Shop now'}</span>
                  <ChevronRight size="0.875rem" strokeWidth={2} />
                </Link>
              ) : null}
            </div>
          </div>
        </aside>
      ) : null}
      {homepageQuery.isError && !slide && !sideBanner ? (
        <p className="hero__load-error" role="status">ব্যানার লোড করা যায়নি: {homepageQuery.error.message}</p>
      ) : null}
    </section>
  );
};

export default Hero;
