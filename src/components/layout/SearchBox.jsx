import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { getSearchSuggestions } from '@/services/catalogApi';
import styles from './SearchBox.module.css';

const groups = [
  ['products', 'Products'],
  ['categories', 'Categories'],
  ['brands', 'Brands'],
];
const emptySuggestions = { products: [], categories: [], brands: [] };

function SearchBox() {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setFocused(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, []);

  const suggestionsQuery = useQuery({
    queryKey: ['catalog', 'search-suggestions', debouncedQuery],
    queryFn: ({ signal }) => getSearchSuggestions(debouncedQuery, { signal }),
    enabled: focused && debouncedQuery.length >= 2,
    staleTime: 30_000,
  });
  const suggestions = suggestionsQuery.data || emptySuggestions;
  const options = useMemo(() => groups.flatMap(([type]) => (
    (suggestions[type] || []).map((item) => ({
      type,
      item,
      to: type === 'products'
        ? `/product/${item.slug || item.id}`
        : type === 'categories'
          ? `/c/${item.path}`
          : `/search?brand=${encodeURIComponent(item.slug)}`,
      label: item.name,
    }))
  )), [suggestions]);
  const showList = focused && query.trim().length >= 2;
  const waitingForDebounce = query.trim() !== debouncedQuery;

  const submit = (event) => {
    event.preventDefault();
    const activeOption = options[activeIndex];
    if (activeOption) navigate(activeOption.to);
    else navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : '/search');
    setFocused(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setFocused(false);
      setActiveIndex(-1);
    } else if (event.key === 'ArrowDown' && options.length) {
      event.preventDefault();
      setFocused(true);
      setActiveIndex((index) => (index + 1) % options.length);
    } else if (event.key === 'ArrowUp' && options.length) {
      event.preventDefault();
      setActiveIndex((index) => (index <= 0 ? options.length - 1 : index - 1));
    }
  };

  return (
    <div className={`navbar__search-wrap ${styles.wrap}`} ref={wrapperRef}>
      <form className="navbar__search" onSubmit={submit} role="search">
        <Search size="1.25rem" strokeWidth={1.8} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(-1);
          }}
          onFocus={() => setFocused(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search for something you'll love..."
          aria-label="Search products, categories, and brands"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls="search-suggestions"
          aria-activedescendant={activeIndex >= 0 ? `search-suggestion-${activeIndex}` : undefined}
        />
      </form>
      {showList ? (
        <div className={styles.suggestions} id="search-suggestions" role="listbox" aria-label="Search suggestions">
          {waitingForDebounce || suggestionsQuery.isPending ? <p className={styles.status}>Searching…</p> : null}
          {suggestionsQuery.isError ? <p className={styles.status} role="status">Suggestions unavailable. Press Enter to search.</p> : null}
          {!waitingForDebounce && !suggestionsQuery.isPending && !suggestionsQuery.isError && options.length === 0 ? (
            <p className={styles.status}>No suggestions found. Press Enter to search.</p>
          ) : null}
          {!waitingForDebounce && !suggestionsQuery.isPending && !suggestionsQuery.isError ? groups.map(([type, label]) => {
            const groupItems = suggestions[type] || [];
            if (!groupItems.length) return null;
            return (
              <div className={styles.group} role="group" aria-label={label} key={type}>
                <span className={styles.groupLabel}>{label}</span>
                {groupItems.map((item) => {
                  const index = options.findIndex((option) => option.type === type && option.item.id === item.id);
                  return (
                    <button
                      type="button"
                      role="option"
                      id={`search-suggestion-${index}`}
                      aria-selected={index === activeIndex}
                      className={index === activeIndex ? styles.optionActive : styles.option}
                      key={item.id}
                      tabIndex={-1}
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => {
                        navigate(options[index].to);
                        setFocused(false);
                      }}
                    >
                      <span>{item.name}</span>
                      {type === 'products' && item.price != null ? <small>৳ {Number(item.price).toLocaleString('en-BD')}</small> : null}
                    </button>
                  );
                })}
              </div>
            );
          }) : null}
        </div>
      ) : null}
    </div>
  );
}

export default SearchBox;
