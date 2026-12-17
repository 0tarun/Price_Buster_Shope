import { useContext } from 'react';
import { HeroCategoryContext } from './heroCategoryContext';

export function useHeroCategories() {
  const context = useContext(HeroCategoryContext);
  if (!context) {
    throw new Error('useHeroCategories must be used inside HeroCategoryProvider');
  }
  return context;
}
