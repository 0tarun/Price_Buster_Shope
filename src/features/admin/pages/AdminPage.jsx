import { useEffect, useMemo, useState } from 'react';
import { Film, ImagePlus, LayoutDashboard, LogOut, Package, PackagePlus, Pencil, Search, Sparkles, Trash2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import CloudImage from '@/components/ui/CloudImage';
import { useCategoryTree } from '@/features/catalog/hooks/useCategoryTree';
import {
  deleteAdminProduct,
  getBrands,
  getAdminHomepageSettings,
  getAdminProducts,
  hasAdminKey,
  loginAdmin,
  logoutAdmin,
  saveAdminProduct,
  saveHomepageSettings,
  uploadAdminImage,
  uploadAdminVideo,
} from '@/services/catalogApi';
import '@/features/admin/styles/admin.css';

const emptyProduct = {
  name: '',
  brand: '',
  categoryPath: '',
  subCategory: '',
  tagline: '',
  subtitle: '',
  price: '',
  oldPrice: '',
  stockLeft: '',
  rating: '0',
  shortDescription: '',
  highlightsText: '',
  howToUseText: '',
  sizesText: '',
  detailsText: '',
  deliveryEta: '',
  deliveryNote: '',
  imageFiles: [],
  imagePublicIds: [],
  imagePublicId: '',
  videoUrl: '',
  videoPublicId: '',
  videoFile: null,
};

const emptyHero = {
  eyebrow: '',
  title: '',
  subtitle: '',
  image: '',
  imagePublicId: '',
  buttonLabel: 'Shop now',
  productId: '',
};

const emptySideBanner = {
  eyebrow: 'Special Offer',
  title: '',
  description: '',
  image: '',
  imagePublicId: '',
  price: '',
  oldPrice: '',
  buttonLabel: 'Shop now',
  productId: '',
  endTime: '',
};

const emptyCustomerVideo = {
  author: '',
  quote: '',
  product: '',
  productId: '',
  videoUrl: '',
  videoPublicId: '',
};

function parseLines(value) {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function flattenCategories(categories, depth = 0) {
  return categories.flatMap((category) => [
    { ...category, depth },
    ...flattenCategories(category.children || [], depth + 1),
  ]);
}

function parseDetails(value) {
  return Object.fromEntries(parseLines(value).map((line) => {
    const separator = line.indexOf(':');
    return separator > 0
      ? [line.slice(0, separator).trim(), line.slice(separator + 1).trim()]
      : [line, ''];
  }));
}

function toLocalDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

function findCategoryOption(options, pathOrSlug) {
  if (!pathOrSlug) return null;
  const target = String(pathOrSlug).trim().toLowerCase();
  return (
    options.find((c) => c.path?.toLowerCase() === target) ||
    options.find((c) => c.slug?.toLowerCase() === target) ||
    options.find((c) => c.legacySlugs?.some((s) => s.toLowerCase() === target)) ||
    options.find((c) => c.id === pathOrSlug) ||
    null
  );
}

function productToForm(product, categoryOptions = []) {
  const matched = findCategoryOption(categoryOptions, product.categoryPath || product.category);
  return {
    name: product.name || '',
    brand: product.brand || '',
    categoryPath: matched ? matched.path : (product.categoryPath || product.category || ''),
    subCategory: product.subCategory || '',
    tagline: product.tagline || '',
    subtitle: product.subtitle || '',
    price: String(product.price ?? ''),
    oldPrice: String(product.oldPrice ?? ''),
    stockLeft: String(product.stockLeft ?? ''),
    rating: String(product.rating ?? 0),
    shortDescription: product.shortDescription || '',
    highlightsText: (product.highlights || []).map((item) => `${item.title || ''}: ${item.text || ''}`).join('\n'),
    howToUseText: (product.howToUse || []).join('\n'),
    sizesText: (product.sizes || []).join(', '),
    detailsText: Object.entries(product.details || {}).map(([key, value]) => `${key}: ${value}`).join('\n'),
    deliveryEta: product.delivery?.eta || '',
    deliveryNote: product.delivery?.note || '',
    imageFiles: [],
    videoUrl: product.videoUrl || '',
    videoPublicId: product.videoPublicId || '',
    videoFile: null,
  };
}

function AdminPage() {
  const categoryQuery = useCategoryTree();
  const brandsQuery = useQuery({
    queryKey: ['catalog', 'brands'],
    queryFn: ({ signal }) => getBrands({ signal }),
    staleTime: 5 * 60 * 1000,
  });
  const categoryOptions = flattenCategories(categoryQuery.data?.tree || []);
  const brands = brandsQuery.data || [];
  const [authenticated, setAuthenticated] = useState(hasAdminKey);
  const [adminKey, setAdminKey] = useState('');
  const [products, setProducts] = useState([]);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [editingProduct, setEditingProduct] = useState(null);
  const [existingImages, setExistingImages] = useState([]);
  const [heroSlides, setHeroSlides] = useState([]);
  const [heroForm, setHeroForm] = useState(emptyHero);
  const [heroFile, setHeroFile] = useState(null);
  const [editingHeroId, setEditingHeroId] = useState(null);
  const [sideBanner, setSideBanner] = useState(null);
  const [sideBannerForm, setSideBannerForm] = useState(emptySideBanner);
  const [sideBannerFile, setSideBannerFile] = useState(null);
  const [customerVideos, setCustomerVideos] = useState([]);
  const [videoForm, setVideoForm] = useState(emptyCustomerVideo);
  const [videoFile, setVideoFile] = useState(null);
  const [editingVideoId, setEditingVideoId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [productSearch, setProductSearch] = useState('');

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q) ||
        p.categoryLabel?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q),
    );
  }, [products, productSearch]);

  const inStockCount = useMemo(
    () => products.filter((p) => Number(p.stockLeft) > 0).length,
    [products],
  );

  async function refreshDashboard() {
    const [savedProducts, settingsResponse] = await Promise.all([
      getAdminProducts(),
      getAdminHomepageSettings(),
    ]);
    setProducts(savedProducts);
    setHeroSlides(settingsResponse.heroSlides || []);
    setSideBanner(settingsResponse.sideBanner || null);
    setSideBannerForm(settingsResponse.sideBanner
      ? { ...settingsResponse.sideBanner, endTime: toLocalDateTime(settingsResponse.sideBanner.endTime) }
      : emptySideBanner);
    setCustomerVideos(settingsResponse.customerVideos || []);
  }

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    async function loadDashboard() {
      try {
        const [savedProducts, settingsResponse] = await Promise.all([
          getAdminProducts(),
          getAdminHomepageSettings(),
        ]);
        if (!active) return;
        setProducts(savedProducts);
        setHeroSlides(settingsResponse.heroSlides || []);
        setSideBanner(settingsResponse.sideBanner || null);
        setSideBannerForm(settingsResponse.sideBanner
          ? { ...settingsResponse.sideBanner, endTime: toLocalDateTime(settingsResponse.sideBanner.endTime) }
          : emptySideBanner);
        setCustomerVideos(settingsResponse.customerVideos || []);
      } catch (loadError) {
        if (active) setError(loadError.message);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, [authenticated]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await loginAdmin(adminKey);
      setAuthenticated(true);
      setAdminKey('');
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  };

  const updateProductField = (event) => {
    const { name, value } = event.target;
    setProductForm((current) => ({ ...current, [name]: value }));
  };

  const handleProductSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const uploadedImages = [];
      const uploadedPublicIds = [];
      for (const file of productForm.imageFiles) {
        const uploaded = await uploadAdminImage(file);
        uploadedImages.push(uploaded.url);
        uploadedPublicIds.push(uploaded.publicId);
      }
      const images = [...existingImages, ...uploadedImages];
      if (!images.length) throw new Error('Please select or keep at least one product image.');

      const selectedCategory = findCategoryOption(categoryOptions, productForm.categoryPath);
      const categorySlug = selectedCategory?.slug || productForm.categoryPath.split('/').pop() || 'general';
      const categoryPath = selectedCategory?.path || productForm.categoryPath || categorySlug;
      const categoryLabel = selectedCategory?.name || categorySlug;
      const categoryId = selectedCategory?.id || null;

      const matchedBrand = brands.find((brand) => brand.name.toLowerCase() === productForm.brand.trim().toLowerCase());
      const sameExistingBrand = editingProduct?.brand?.trim().toLowerCase() === productForm.brand.trim().toLowerCase();

      const uploadedVideo = productForm.videoFile ? await uploadAdminVideo(productForm.videoFile) : null;
      const videoUrl = uploadedVideo?.url || productForm.videoUrl || '';
      const videoPublicId = uploadedVideo?.publicId || productForm.videoPublicId || '';

      const saved = await saveAdminProduct({
        name: productForm.name.trim(),
        brand: productForm.brand.trim(),
        brandId: matchedBrand?.id || (sameExistingBrand ? editingProduct?.brandId : null),
        category: categorySlug,
        categoryId,
        categoryPath,
        categoryLabel,
        subCategory: productForm.subCategory.trim(),
        tagline: productForm.tagline.trim(),
        subtitle: productForm.subtitle.trim(),
        price: Number(productForm.price),
        oldPrice: productForm.oldPrice === '' ? 0 : Number(productForm.oldPrice),
        discountPercent: Number(productForm.oldPrice) > Number(productForm.price)
          ? Math.round((1 - Number(productForm.price) / Number(productForm.oldPrice)) * 100)
          : 0,
        rating: Number(productForm.rating) || 0,
        shortDescription: productForm.shortDescription.trim(),
        description: productForm.shortDescription.trim(),
        highlights: parseLines(productForm.highlightsText).map((line) => {
          const separator = line.indexOf(':');
          return separator > 0
            ? { title: line.slice(0, separator).trim(), text: line.slice(separator + 1).trim() }
            : { title: line, text: '' };
        }),
        howToUse: parseLines(productForm.howToUseText),
        delivery: { eta: productForm.deliveryEta.trim(), note: productForm.deliveryNote.trim() },
        image: images[0],
        imagePublicId: uploadedPublicIds[0] || editingProduct?.imagePublicId || '',
        imagePublicIds: uploadedPublicIds.length ? uploadedPublicIds : (editingProduct?.imagePublicIds || []),
        thumbnail: images[0],
        images,
        videoUrl,
        videoPublicId,
        sizes: productForm.sizesText.split(',').map((size) => size.trim()).filter(Boolean),
        details: parseDetails(productForm.detailsText),
        stockLeft: Number(productForm.stockLeft) || 0,
        inStock: Number(productForm.stockLeft) > 0,
      }, editingProduct?.mongoId);
      setMessage(`“${saved.name}” ${editingProduct ? 'আপডেট' : 'সংরক্ষণ'} হয়েছে।`);
      setProductForm(emptyProduct);
      setEditingProduct(null);
      setExistingImages([]);
      await refreshDashboard();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  };

  const handleHeroSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const uploaded = heroFile ? await uploadAdminImage(heroFile) : null;
      const image = uploaded?.url || heroForm.image;
      if (!image) throw new Error('Please upload a homepage banner image.');
      const savedSlide = {
        ...heroForm,
        imagePublicId: uploaded?.publicId || heroForm.imagePublicId || '',
        image,
        id: editingHeroId || (window.crypto.randomUUID ? window.crypto.randomUUID() : `banner-${Date.now()}`),
        eyebrow: heroForm.eyebrow.trim(),
        title: heroForm.title.trim(),
        subtitle: heroForm.subtitle.trim(),
        buttonLabel: heroForm.buttonLabel.trim() || 'Shop now',
      };
      const nextSlides = editingHeroId
        ? heroSlides.map((slide) => (slide.id === editingHeroId ? savedSlide : slide))
        : [...heroSlides, savedSlide];
      const saved = await saveHomepageSettings({ heroSlides: nextSlides, sideBanner, customerVideos });
      setHeroSlides(saved.heroSlides);
      setSideBanner(saved.sideBanner);
      setHeroForm(emptyHero);
      setHeroFile(null);
      setEditingHeroId(null);
      setMessage(`বড় ব্যানার ${editingHeroId ? 'আপডেট' : 'যোগ'} হয়েছে।`);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  };

  const handleEditHero = (slide) => {
    setEditingHeroId(slide.id);
    setHeroForm({ ...emptyHero, ...slide });
    setHeroFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteHero = async (slide) => {
    if (!window.confirm(`“${slide.title}” ব্যানারটি মুছে ফেলবেন?`)) return;
    setError('');
    setMessage('');
    try {
      const nextSlides = heroSlides.filter((item) => item.id !== slide.id);
      const saved = await saveHomepageSettings({ heroSlides: nextSlides, sideBanner, customerVideos });
      setHeroSlides(saved.heroSlides);
      setSideBanner(saved.sideBanner);
      if (editingHeroId === slide.id) {
        setEditingHeroId(null);
        setHeroForm(emptyHero);
        setHeroFile(null);
      }
      setMessage('বড় ব্যানার মুছে ফেলা হয়েছে।');
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const handleSideBannerSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const uploaded = sideBannerFile ? await uploadAdminImage(sideBannerFile) : null;
      const image = uploaded?.url || sideBannerForm.image;
      if (!image) throw new Error('পাশের ব্যানারের জন্য একটি ছবি বাছুন।');
      const banner = {
        ...sideBannerForm,
        image,
        imagePublicId: uploaded?.publicId || sideBannerForm.imagePublicId || '',
        price: Number(sideBannerForm.price),
        oldPrice: Number(sideBannerForm.oldPrice) || 0,
        buttonLabel: sideBannerForm.buttonLabel.trim() || 'Shop now',
        endTime: sideBannerForm.endTime ? new Date(sideBannerForm.endTime).toISOString() : '',
      };
      const saved = await saveHomepageSettings({ heroSlides, sideBanner: banner, customerVideos });
      setHeroSlides(saved.heroSlides);
      setSideBanner(saved.sideBanner);
      setSideBannerForm({ ...saved.sideBanner, endTime: toLocalDateTime(saved.sideBanner.endTime) });
      setSideBannerFile(null);
      setMessage('পাশের ছোট ব্যানার সংরক্ষণ হয়েছে।');
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSideBanner = async () => {
    if (!window.confirm('পাশের ছোট ব্যানারটি মুছে ফেলবেন?')) return;
    setError('');
    setMessage('');
    try {
      const saved = await saveHomepageSettings({ heroSlides, sideBanner: null, customerVideos });
      setHeroSlides(saved.heroSlides);
      setSideBanner(null);
      setSideBannerForm(emptySideBanner);
      setSideBannerFile(null);
      setMessage('পাশের ছোট ব্যানার মুছে ফেলা হয়েছে।');
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const handleCustomerVideoSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const uploaded = videoFile ? await uploadAdminVideo(videoFile) : null;
      const videoUrl = uploaded?.url || videoForm.videoUrl;
      if (!videoUrl) throw new Error('ভিডিও ফাইল বাছুন।');
      const savedVideo = {
        ...videoForm,
        id: editingVideoId || (window.crypto.randomUUID ? window.crypto.randomUUID() : `video-${Date.now()}`),
        author: videoForm.author.trim(),
        quote: videoForm.quote.trim(),
        product: videoForm.product.trim(),
        videoUrl,
        videoPublicId: uploaded?.publicId || videoForm.videoPublicId || '',
      };
      const nextVideos = editingVideoId
        ? customerVideos.map((item) => (item.id === editingVideoId ? savedVideo : item))
        : [...customerVideos, savedVideo];
      const saved = await saveHomepageSettings({ heroSlides, sideBanner, customerVideos: nextVideos });
      setHeroSlides(saved.heroSlides);
      setSideBanner(saved.sideBanner);
      setCustomerVideos(saved.customerVideos);
      setVideoForm(emptyCustomerVideo);
      setVideoFile(null);
      setEditingVideoId(null);
      setMessage(`ভিডিও ${editingVideoId ? 'আপডেট' : 'যোগ'} হয়েছে।`);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  };

  const handleEditVideo = (video) => {
    setEditingVideoId(video.id);
    setVideoForm({ ...emptyCustomerVideo, ...video });
    setVideoFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteVideo = async (video) => {
    if (!window.confirm(`“${video.product}” ভিডিওটি মুছে ফেলবেন?`)) return;
    setError('');
    setMessage('');
    try {
      const nextVideos = customerVideos.filter((item) => item.id !== video.id);
      const saved = await saveHomepageSettings({ heroSlides, sideBanner, customerVideos: nextVideos });
      setCustomerVideos(saved.customerVideos);
      if (editingVideoId === video.id) {
        setEditingVideoId(null);
        setVideoForm(emptyCustomerVideo);
        setVideoFile(null);
      }
      setMessage('ভিডিওটি মুছে ফেলা হয়েছে।');
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`“${product.name}” মুছে ফেলবেন?`)) return;
    setError('');
    setMessage('');
    try {
      await deleteAdminProduct(product.mongoId);
      setProducts((current) => current.filter((item) => item.mongoId !== product.mongoId));
      setMessage('প্রোডাক্ট মুছে ফেলা হয়েছে।');
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const startEditing = (product) => {
    setActiveTab('products');
    setEditingProduct(product);
    setProductForm(productToForm(product, categoryOptions));
    const imgs = product.images?.length
      ? [...product.images]
      : product.image ? [product.image] : [];
    setExistingImages(imgs);
    window.requestAnimationFrame(() => {
      const formSection = document.getElementById('admin-product-section');
      if (formSection) {
        formSection.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  };

  const cancelEditing = () => {
    setEditingProduct(null);
    setProductForm(emptyProduct);
    setExistingImages([]);
  };

  const removeExistingImage = (indexToRemove) => {
    setExistingImages((current) => current.filter((_, idx) => idx !== indexToRemove));
  };

  const handleLogout = () => {
    logoutAdmin();
    setAuthenticated(false);
    setProducts([]);
    setHeroSlides([]);
    setSideBanner(null);
    setCustomerVideos([]);
  };

  if (!authenticated) {
    return (
      <main className="admin-login">
        <form className="admin-login__card" onSubmit={handleLogin}>
          <div className="admin-eyebrow">PRICE BUSTER SHOP</div>
          <h1>অ্যাডমিন লগইন</h1>
          <p>ড্যাশবোর্ডে যেতে আপনার backend admin key দিন।</p>
          {error ? <div className="admin-alert admin-alert--error" role="alert">{error}</div> : null}
          {categoryQuery.isError ? <div className="admin-alert admin-alert--error" role="alert">ক্যাটাগরি লোড করা যায়নি: {categoryQuery.error.message}</div> : null}
          <label htmlFor="admin-key">Admin key</label>
          <input
            id="admin-key"
            type="password"
            autoComplete="current-password"
            value={adminKey}
            onChange={(event) => setAdminKey(event.target.value)}
            required
          />
          <button className="admin-button" type="submit" disabled={busy}>
            {busy ? 'যাচাই হচ্ছে…' : 'ড্যাশবোর্ডে প্রবেশ'}
          </button>
        </form>
      </main>
    );
  }

  const navItems = [
    { id: 'overview', label: 'ড্যাশবোর্ড', icon: LayoutDashboard },
    { id: 'products', label: 'প্রোডাক্ট', badge: products.length, icon: PackagePlus },
    { id: 'hero', label: 'বড় ব্যানার', badge: heroSlides.length, icon: ImagePlus },
    { id: 'side', label: 'পাশের অফার', icon: Sparkles },
    { id: 'videos', label: 'Customer Videos', badge: customerVideos.length, icon: Film },
  ];

  const activeNav = navItems.find((item) => item.id === activeTab) || navItems[0];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="অ্যাডমিন নেভিগেশন">
        <div className="admin-sidebar__brand">
          <div className="admin-eyebrow">PRICE BUSTER SHOP</div>
          <h2>Admin Panel</h2>
        </div>

        <nav className="admin-sidebar__nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`admin-nav-btn ${isActive ? 'admin-nav-btn--active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size="1.0625rem" aria-hidden="true" />
                <span className="admin-nav-btn__label">{item.label}</span>
                {item.badge !== undefined ? (
                  <span className="admin-nav-btn__badge">{item.badge}</span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="admin-sidebar__footer">
          <button type="button" className="admin-nav-btn admin-nav-btn--logout" onClick={handleLogout}>
            <LogOut size="1.0625rem" aria-hidden="true" />
            <span className="admin-nav-btn__label">লগআউট</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <h1>{activeNav.label}</h1>
            <p>প্রোডাক্ট, ব্যানার এবং customer video পরিচালনা করুন।</p>
          </div>
        </header>

        {error ? <div className="admin-alert admin-alert--error" role="alert">{error}</div> : null}
        {message ? <div className="admin-alert admin-alert--success" role="status">{message}</div> : null}

        {activeTab === 'overview' ? (
          <>
            <section className="admin-stats" aria-label="ড্যাশবোর্ড সারসংক্ষেপ">
              <div className="admin-stat-card">
                <div className="admin-stat-card__icon"><Package size="1.25rem" /></div>
                <div>
                  <span className="admin-stat-card__label">মোট প্রোডাক্ট</span>
                  <strong className="admin-stat-card__value">{products.length}</strong>
                </div>
              </div>
              <div className="admin-stat-card">
                <div className="admin-stat-card__icon"><LayoutDashboard size="1.25rem" /></div>
                <div>
                  <span className="admin-stat-card__label">ইন-স্টক প্রোডাক্ট</span>
                  <strong className="admin-stat-card__value">{inStockCount}</strong>
                </div>
              </div>
              <div className="admin-stat-card">
                <div className="admin-stat-card__icon"><ImagePlus size="1.25rem" /></div>
                <div>
                  <span className="admin-stat-card__label">বড় ব্যানার</span>
                  <strong className="admin-stat-card__value">{heroSlides.length}</strong>
                </div>
              </div>
              <div className="admin-stat-card">
                <div className="admin-stat-card__icon"><Film size="1.25rem" /></div>
                <div>
                  <span className="admin-stat-card__label">Customer Videos</span>
                  <strong className="admin-stat-card__value">{customerVideos.length}/30</strong>
                </div>
              </div>
            </section>

            <section className="admin-panel">
              <div className="admin-panel__heading admin-panel__heading--split">
                <div className="admin-panel__heading-title">
                  <Package size="1.25rem" />
                  <div><h2>সাম্প্রতিক প্রোডাক্ট</h2><p>সর্বশেষ যোগ করা প্রোডাক্টগুলো</p></div>
                </div>
                <button type="button" className="admin-button" onClick={() => setActiveTab('products')}>
                  সব প্রোডাক্ট দেখুন
                </button>
              </div>
              {products.length ? (
                <div className="admin-products">
                  {products.slice(0, 5).map((product) => (
                    <article className="admin-product" key={product.mongoId}>
                      <CloudImage
                        publicId={product.image}
                        alt=""
                        className="admin-product__image"
                        imageClassName="admin-product__image-content"
                        aspectRatio="1 / 1"
                      />
                      <div className="admin-product__info">
                        <strong>{product.name}</strong>
                        <span>{product.categoryLabel || product.category} · ৳ {Number(product.price).toLocaleString('en-BD')} · স্টক {product.stockLeft}</span>
                      </div>
                      <button type="button" className="admin-icon-button" onClick={() => startEditing(product)} aria-label={`${product.name} সম্পাদনা`}><Pencil size="1.0625rem" /></button>
                    </article>
                  ))}
                </div>
              ) : <p className="admin-empty">এখনো কোনো প্রোডাক্ট যোগ করা হয়নি।</p>}
            </section>
          </>
        ) : null}

      {activeTab === 'hero' ? (
      <section className="admin-panel">
        <div className="admin-panel__heading">
          <ImagePlus size="1.25rem" />
          <div><h2>{editingHeroId ? 'বড় ব্যানার সম্পাদনা' : 'বড় ব্যানার যোগ করুন'}</h2><p>একাধিক ব্যানার যোগ করুন; হোমপেজে এগুলো স্লাইড হিসেবে দেখাবে।</p></div>
        </div>
        <form onSubmit={handleHeroSubmit} className="admin-form admin-form--hero">
          <label>ছোট শিরোনাম<input value={heroForm.eyebrow} onChange={(event) => setHeroForm({ ...heroForm, eyebrow: event.target.value })} maxLength="100" required /></label>
          <label>ব্যানার শিরোনাম<textarea value={heroForm.title} onChange={(event) => setHeroForm({ ...heroForm, title: event.target.value })} maxLength="160" required rows="2" /></label>
          <label className="admin-form__wide">বর্ণনা<textarea value={heroForm.subtitle} onChange={(event) => setHeroForm({ ...heroForm, subtitle: event.target.value })} maxLength="300" required rows="2" /></label>
          <label>বাটনের লেখা<input value={heroForm.buttonLabel} onChange={(event) => setHeroForm({ ...heroForm, buttonLabel: event.target.value })} maxLength="60" /></label>
          <label>কোন প্রোডাক্টে যাবে
            <select value={heroForm.productId} onChange={(event) => setHeroForm({ ...heroForm, productId: event.target.value })}>
              <option value="">প্রোডাক্ট বাছুন</option>
              {products.map((product) => <option key={product.mongoId} value={product.id}>{product.name}</option>)}
            </select>
          </label>
          <label className="admin-upload">
            বড় ব্যানারের ছবি
            <input type="file" accept="image/*" onChange={(event) => setHeroFile(event.target.files?.[0] || null)} />
            <span>{heroFile?.name || (heroForm.image ? 'বর্তমান ছবি সেট করা আছে · নতুন ছবি বাছুন' : 'ছবি বাছুন')}</span>
          </label>
          {heroForm.image ? (
            <CloudImage
              publicId={heroForm.image}
              alt="Banner preview"
              className="admin-hero-preview"
              imageClassName="admin-preview-image"
              aspectRatio="16 / 9"
            />
          ) : null}
          <div className="admin-form__actions admin-form__wide">
            <button className="admin-button" type="submit" disabled={busy}>{busy ? 'সংরক্ষণ হচ্ছে…' : editingHeroId ? 'ব্যানার আপডেট' : 'ব্যানার যোগ করুন'}</button>
            {editingHeroId ? <button className="admin-button admin-button--light" type="button" onClick={() => { setEditingHeroId(null); setHeroForm(emptyHero); setHeroFile(null); }}>বাতিল</button> : null}
          </div>
        </form>
        <div className="admin-banner-list">
          <h3>সংরক্ষিত বড় ব্যানার ({heroSlides.length})</h3>
          {heroSlides.length ? heroSlides.map((slide) => (
            <article className="admin-product" key={slide.id}>
              <CloudImage
                publicId={slide.image}
                alt=""
                className="admin-product__image"
                imageClassName="admin-product__image-content"
                aspectRatio="1 / 1"
              />
              <div className="admin-product__info"><strong>{slide.title}</strong><span>{slide.eyebrow}</span></div>
              <button type="button" className="admin-icon-button" onClick={() => handleEditHero(slide)} aria-label="ব্যানার সম্পাদনা"><Pencil size="1.0625rem" /></button>
              <button type="button" className="admin-icon-button admin-icon-button--danger" onClick={() => handleDeleteHero(slide)} aria-label="ব্যানার মুছুন"><Trash2 size="1.0625rem" /></button>
            </article>
          )) : <p className="admin-empty">এখনো কোনো বড় ব্যানার যোগ করা হয়নি।</p>}
        </div>
      </section>
      ) : null}

      {activeTab === 'side' ? (
      <section className="admin-panel">
        <div className="admin-panel__heading">
          <ImagePlus size="1.25rem" />
          <div><h2>পাশের ছোট ব্যানার</h2><p>হোমপেজের প্রধান ব্যানারের পাশের অফারটি সেট করুন।</p></div>
        </div>
        <form onSubmit={handleSideBannerSubmit} className="admin-form admin-form--hero">
          <label>ছোট শিরোনাম<input value={sideBannerForm.eyebrow} onChange={(event) => setSideBannerForm({ ...sideBannerForm, eyebrow: event.target.value })} maxLength="100" required /></label>
          <label>ব্যানার শিরোনাম<input value={sideBannerForm.title} onChange={(event) => setSideBannerForm({ ...sideBannerForm, title: event.target.value })} maxLength="160" required /></label>
          <label className="admin-form__wide">বর্ণনা<textarea value={sideBannerForm.description} onChange={(event) => setSideBannerForm({ ...sideBannerForm, description: event.target.value })} maxLength="300" rows="2" required /></label>
          <label>দাম (৳)<input type="number" min="0" step="0.01" value={sideBannerForm.price} onChange={(event) => setSideBannerForm({ ...sideBannerForm, price: event.target.value })} required /></label>
          <label>আগের দাম (৳)<input type="number" min="0" step="0.01" value={sideBannerForm.oldPrice} onChange={(event) => setSideBannerForm({ ...sideBannerForm, oldPrice: event.target.value })} /></label>
          <label>অফারের শেষ সময় <span className="admin-hint">(ঐচ্ছিক)</span>
            <input type="datetime-local" value={sideBannerForm.endTime || ''} onChange={(event) => setSideBannerForm({ ...sideBannerForm, endTime: event.target.value })} />
          </label>
          <label>বাটনের লেখা<input value={sideBannerForm.buttonLabel} onChange={(event) => setSideBannerForm({ ...sideBannerForm, buttonLabel: event.target.value })} maxLength="60" /></label>
          <label>কোন প্রোডাক্টে যাবে
            <select value={sideBannerForm.productId} onChange={(event) => setSideBannerForm({ ...sideBannerForm, productId: event.target.value })}>
              <option value="">প্রোডাক্ট বাছুন</option>
              {products.map((product) => <option key={product.mongoId} value={product.id}>{product.name}</option>)}
            </select>
          </label>
          <label className="admin-upload admin-form__wide">
            ছোট ব্যানারের ছবি
            <input type="file" accept="image/*" onChange={(event) => setSideBannerFile(event.target.files?.[0] || null)} />
            <span>{sideBannerFile?.name || (sideBannerForm.image ? 'বর্তমান ছবি সেট করা আছে · নতুন ছবি বাছুন' : 'ছবি বাছুন')}</span>
          </label>
          {sideBannerForm.image ? (
            <CloudImage
              publicId={sideBannerForm.image}
              alt="Side banner preview"
              className="admin-hero-preview"
              imageClassName="admin-preview-image"
              aspectRatio="16 / 9"
            />
          ) : null}
          <div className="admin-form__actions admin-form__wide">
            <button className="admin-button" type="submit" disabled={busy}>{busy ? 'সংরক্ষণ হচ্ছে…' : sideBanner ? 'ছোট ব্যানার আপডেট' : 'ছোট ব্যানার তৈরি'}</button>
            {sideBanner ? <button className="admin-button admin-button--light" type="button" onClick={handleDeleteSideBanner}>ছোট ব্যানার মুছুন</button> : null}
          </div>
        </form>
      </section>
      ) : null}

      {activeTab === 'videos' ? (
      <section className="admin-panel">
        <div className="admin-panel__heading">
          <ImagePlus size="1.25rem" />
          <div><h2>{editingVideoId ? 'Customer video সম্পাদনা' : 'Customer video যোগ করুন'}</h2><p>ভিডিও Cloudinary-তে, আর ভিডিওর তথ্য MongoDB-তে সংরক্ষিত হবে।</p></div>
        </div>
        <form onSubmit={handleCustomerVideoSubmit} className="admin-form admin-form--hero">
          <label>ব্যক্তির নাম<input value={videoForm.author} onChange={(event) => setVideoForm({ ...videoForm, author: event.target.value })} maxLength="100" required /></label>
          <label>প্রোডাক্টের নাম<input value={videoForm.product} onChange={(event) => setVideoForm({ ...videoForm, product: event.target.value })} maxLength="160" required /></label>
          <label className="admin-form__wide">ভিডিওর quote / বক্তব্য<textarea value={videoForm.quote} onChange={(event) => setVideoForm({ ...videoForm, quote: event.target.value })} maxLength="500" rows="2" required /></label>
          <label>কোন প্রোডাক্টে যাবে
            <select value={videoForm.productId} onChange={(event) => setVideoForm({ ...videoForm, productId: event.target.value })}>
              <option value="">প্রোডাক্ট বাছুন (ঐচ্ছিক)</option>
              {products.map((product) => <option key={product.mongoId} value={product.id}>{product.name}</option>)}
            </select>
          </label>
          <label className="admin-upload">
            ভিডিও ফাইল (সর্বোচ্চ ৫০ MB)
            <input type="file" accept="video/*" onChange={(event) => setVideoFile(event.target.files?.[0] || null)} />
            <span>{videoFile?.name || (videoForm.videoUrl ? 'বর্তমান ভিডিও সেট করা আছে · নতুন ভিডিও বাছুন' : 'ভিডিও বাছুন')}</span>
          </label>
          <div className="admin-form__actions admin-form__wide">
            <button className="admin-button" type="submit" disabled={busy || (!editingVideoId && customerVideos.length >= 30)}>{busy ? 'ভিডিও আপলোড হচ্ছে…' : editingVideoId ? 'ভিডিও আপডেট' : 'ভিডিও যোগ করুন'}</button>
            {editingVideoId ? <button className="admin-button admin-button--light" type="button" onClick={() => { setEditingVideoId(null); setVideoForm(emptyCustomerVideo); setVideoFile(null); }}>বাতিল</button> : null}
          </div>
        </form>
        <div className="admin-banner-list">
          <h3>সংরক্ষিত ভিডিও ({customerVideos.length}/৩০)</h3>
          {customerVideos.length ? customerVideos.map((video) => (
            <article className="admin-product" key={video.id}>
              <video src={video.videoUrl} preload="metadata" />
              <div className="admin-product__info"><strong>{video.product}</strong><span>{video.author} · {video.quote}</span></div>
              <button type="button" className="admin-icon-button" onClick={() => handleEditVideo(video)} aria-label="ভিডিও সম্পাদনা"><Pencil size="1.0625rem" /></button>
              <button type="button" className="admin-icon-button admin-icon-button--danger" onClick={() => handleDeleteVideo(video)} aria-label="ভিডিও মুছুন"><Trash2 size="1.0625rem" /></button>
            </article>
          )) : <p className="admin-empty">এখনো কোনো ভিডিও যোগ করা হয়নি।</p>}
        </div>
      </section>
      ) : null}

      {activeTab === 'products' ? (
      <>
      <section className="admin-panel" id="admin-product-section">
        <div className="admin-panel__heading">
          <PackagePlus size="1.25rem" />
          <div><h2>{editingProduct ? `প্রোডাক্ট সম্পাদনা: ${editingProduct.name}` : 'নতুন প্রোডাক্ট যোগ করুন'}</h2><p>তথ্য MongoDB-তে এবং ছবি Cloudinary-তে সংরক্ষিত হবে।</p></div>
        </div>

        {editingProduct ? (
          <div className="admin-alert admin-alert--info admin-edit-banner">
            <span>বর্তমানে <strong>"{editingProduct.name}"</strong> এডিট করা হচ্ছে।</span>
            <button type="button" className="admin-button admin-button--light admin-edit-banner__cancel" onClick={cancelEditing}>
              এডিট বাতিল (নতুন প্রোডাক্ট মোড)
            </button>
          </div>
        ) : null}

        <form onSubmit={handleProductSubmit} className="admin-form">
          <label>প্রোডাক্টের নাম<input name="name" value={productForm.name} onChange={updateProductField} maxLength="160" required /></label>
          <label>ব্র্যান্ড
            <input name="brand" list="admin-brand-options" value={productForm.brand} onChange={updateProductField} maxLength="100" />
            <datalist id="admin-brand-options">
              {brands.map((brand) => <option value={brand.name} key={brand.id} />)}
            </datalist>
          </label>
          <label>ক্যাটাগরি
            <select name="categoryPath" value={productForm.categoryPath} onChange={updateProductField} required disabled={categoryQuery.isPending || categoryQuery.isError}>
              <option value="">ক্যাটাগরি বাছুন</option>
              {categoryOptions.map((category) => (
                <option key={category.id} value={category.path}>
                  {'— '.repeat(category.depth)}{category.name}
                </option>
              ))}
            </select>
          </label>
          <label>সাব-ক্যাটাগরি
            <input name="subCategory" value={productForm.subCategory} onChange={updateProductField} maxLength="100" placeholder="যেমন: Haircare, Skincare, Makeup" />
          </label>
          <label>ট্যাগলাইন<input name="tagline" value={productForm.tagline} onChange={updateProductField} maxLength="200" /></label>
          <label>সাবটাইটেল<input name="subtitle" value={productForm.subtitle} onChange={updateProductField} maxLength="200" /></label>
          <label>দাম (৳)<input name="price" type="number" min="0" step="0.01" value={productForm.price} onChange={updateProductField} required /></label>
          <label>আগের দাম (৳)<input name="oldPrice" type="number" min="0" step="0.01" value={productForm.oldPrice} onChange={updateProductField} /></label>
          <label>স্টক<input name="stockLeft" type="number" min="0" step="1" value={productForm.stockLeft} onChange={updateProductField} required /></label>
          <label>রেটিং (০–৫)<input name="rating" type="number" min="0" max="5" step="0.1" value={productForm.rating} onChange={updateProductField} /></label>
          <label className="admin-form__wide">সংক্ষিপ্ত বর্ণনা<textarea name="shortDescription" value={productForm.shortDescription} onChange={updateProductField} maxLength="2000" rows="3" /></label>
          <label className="admin-form__wide">হাইলাইট <span className="admin-hint">(প্রতি লাইনে শিরোনাম: বিবরণ)</span>
            <textarea name="highlightsText" value={productForm.highlightsText} onChange={updateProductField} rows="3" />
          </label>
          <label className="admin-form__wide">ব্যবহারের নিয়ম <span className="admin-hint">(প্রতি লাইনে একটি ধাপ)</span>
            <textarea name="howToUseText" value={productForm.howToUseText} onChange={updateProductField} rows="3" />
          </label>
          <label className="admin-form__wide">সাইজ / ভ্যারিয়েন্ট <span className="admin-hint">(কমা দিয়ে আলাদা করুন)</span>
            <input name="sizesText" value={productForm.sizesText} onChange={updateProductField} placeholder="যেমন: Small, Medium, Large" />
          </label>
          <label className="admin-form__wide">বৈশিষ্ট্য <span className="admin-hint">(প্রতি লাইনে নাম: বিবরণ)</span>
            <textarea name="detailsText" value={productForm.detailsText} onChange={updateProductField} placeholder={'Size: 300 ml\nউপাদান: Aloe vera'} rows="4" />
          </label>
          <label>ডেলিভারির সময়<input name="deliveryEta" value={productForm.deliveryEta} onChange={updateProductField} placeholder="যেমন: ২–৪ কর্মদিবস" /></label>
          <label>ডেলিভারি নোট<input name="deliveryNote" value={productForm.deliveryNote} onChange={updateProductField} /></label>

          {existingImages.length > 0 ? (
            <div className="admin-form__wide admin-existing-images">
              <span className="admin-hint admin-existing-images__label">
                বর্তমান সংরক্ষিত ছবি ({existingImages.length}টি) — মুছে ফেলতে × চাপুন:
              </span>
              <div className="admin-existing-images__grid">
                {existingImages.map((img, idx) => (
                  <div key={idx} className="admin-existing-images__item">
                    <CloudImage publicId={img} alt="" className="admin-existing-images__frame" imageClassName="admin-preview-image" />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(idx)}
                      className="admin-existing-images__remove"
                      title="ছবি মুছুন"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <label className="admin-upload admin-form__wide">
            {editingProduct ? 'নতুন ছবি যোগ করুন (ঐচ্ছিক)' : 'প্রোডাক্টের ছবি'}
            <input type="file" accept="image/*" multiple onChange={(event) => setProductForm((current) => ({ ...current, imageFiles: Array.from(event.target.files || []) }))} />
            <span>{productForm.imageFiles.length ? `${productForm.imageFiles.length}টি নতুন ছবি বাছাই করা হয়েছে` : 'এক বা একাধিক ছবি বাছুন · সর্বোচ্চ ৫০ MB প্রতি ছবি'}</span>
          </label>
          <label className="admin-upload admin-form__wide">
            প্রোডাক্ট ভিডিও <span className="admin-hint">(ঐচ্ছিক · সর্বোচ্চ ৫০ MB)</span>
            <input type="file" accept="video/*" onChange={(event) => setProductForm((current) => ({ ...current, videoFile: event.target.files?.[0] || null }))} />
            <span>{productForm.videoFile?.name || (productForm.videoUrl ? 'বর্তমান ভিডিও সেট করা আছে · নতুন ভিডিও বাছুন' : 'ভিডিও বাছুন')}</span>
          </label>
          <div className="admin-form__actions admin-form__wide">
            <button className="admin-button" type="submit" disabled={busy}>{busy ? 'সংরক্ষণ হচ্ছে…' : editingProduct ? 'পরিবর্তন সংরক্ষণ করুন' : 'প্রোডাক্ট সংরক্ষণ'}</button>
            {editingProduct ? <button className="admin-button admin-button--light" type="button" onClick={cancelEditing}>বাতিল</button> : null}
          </div>
        </form>
      </section>

      <section className="admin-panel">
        <div className="admin-panel__heading admin-panel__heading--split">
          <div className="admin-panel__heading-title">
            <PackagePlus size="1.25rem" />
            <div><h2>সংরক্ষিত প্রোডাক্ট</h2><p>{filteredProducts.length}টি প্রোডাক্ট দেখানো হচ্ছে</p></div>
          </div>
          <div className="admin-search">
            <Search size="1rem" aria-hidden="true" />
            <input
              type="search"
              placeholder="নাম, ব্র্যান্ড বা ক্যাটাগরি দিয়ে খুঁজুন…"
              value={productSearch}
              onChange={(event) => setProductSearch(event.target.value)}
            />
          </div>
        </div>
        {filteredProducts.length ? (
          <div className="admin-products">
            {filteredProducts.map((product) => (
              <article className="admin-product" key={product.mongoId}>
                <CloudImage
                  publicId={product.image}
                  alt=""
                  className="admin-product__image"
                  imageClassName="admin-product__image-content"
                  aspectRatio="1 / 1"
                />
                <div className="admin-product__info">
                  <strong>{product.name}</strong>
                  <span>{product.categoryLabel || product.category} · ৳ {Number(product.price).toLocaleString('en-BD')} · স্টক {product.stockLeft}</span>
                </div>
                <button type="button" className="admin-icon-button" onClick={() => startEditing(product)} aria-label={`${product.name} সম্পাদনা`}><Pencil size="1.0625rem" /></button>
                <button type="button" className="admin-icon-button admin-icon-button--danger" onClick={() => handleDelete(product)} aria-label={`${product.name} মুছুন`}><Trash2 size="1.0625rem" /></button>
              </article>
            ))}
          </div>
        ) : <p className="admin-empty">{productSearch ? 'এই নামে কোনো প্রোডাক্ট পাওয়া যায়নি।' : 'এখনো কোনো প্রোডাক্ট যোগ করা হয়নি।'}</p>}
      </section>
      </>
      ) : null}
      </main>
    </div>
  );
}

export default AdminPage;
