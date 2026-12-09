import { useQuery } from '@tanstack/react-query';
import { getBrands } from '@/services/catalogApi';
import '@/features/home/components/Brands.css';

const defaultBrandNames = ['BOTANIC', 'pure & kind', 'SONORA', 'living / well', 'NATURÉ', 'everyday'];

function Brands() {
  const query = useQuery({
    queryKey: ['catalog', 'brands'],
    queryFn: ({ signal }) => getBrands({ signal }),
    staleTime: 5 * 60 * 1000,
  });

  // Use curated aesthetic brand names as in the original design, or clean API brand names
  const validApiBrands = query.data?.filter(
    (b) => b?.name && !b.name.includes('(') && b.name.length <= 20
  );
  const brands = validApiBrands?.length >= 6
    ? validApiBrands.slice(0, 6).map((b) => b.name)
    : defaultBrandNames;

  return (
    <section className="brands">
      <div className="brands__label">TRUSTED PARTNERS · BRANDS YOU LOVE</div>
      <div className="brands__row" aria-label="Trusted brands">
        {brands.map((brand) => (
          <span key={brand} className="brands__item">
            {brand}
          </span>
        ))}
      </div>
    </section>
  );
}

export default Brands;
