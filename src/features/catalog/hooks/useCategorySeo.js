import { useEffect } from 'react';

function upsertMeta(name, content) {
  let element = document.head.querySelector(`meta[name="${name}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.name = name;
    document.head.append(element);
  }
  element.content = content;
  return element;
}

/**
 * @param {{category:object,trail:Array<object>}} props
 */
export function useCategorySeo({ category, trail }) {
  useEffect(() => {
    if (!category || !trail) return undefined;
    const previousTitle = document.title;
    const description = category.seo?.description || category.description || category.subtitle || '';
    document.title = category.seo?.title || `${category.name} | Prize Buster Shop`;
    const previousDescriptionMeta = document.head.querySelector('meta[name="description"]');
    const descriptionMeta = upsertMeta('description', description);
    const previousDescription = previousDescriptionMeta?.content;
    let canonical = document.head.querySelector('link[rel="canonical"]');
    const previousCanonical = canonical?.href;
    const createdCanonical = !canonical;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.append(canonical);
    }
    canonical.href = `${window.location.origin}/c/${category.path}`;

    const structuredData = document.createElement('script');
    structuredData.type = 'application/ld+json';
    structuredData.dataset.categoryBreadcrumbs = 'true';
    structuredData.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: trail.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: `${window.location.origin}/c/${item.path}`,
      })),
    });
    document.head.append(structuredData);

    return () => {
      document.title = previousTitle;
      if (previousDescriptionMeta) previousDescriptionMeta.content = previousDescription;
      else descriptionMeta.remove();
      if (createdCanonical) canonical.remove();
      else canonical.href = previousCanonical;
      structuredData.remove();
    };
  }, [category, trail]);
}
