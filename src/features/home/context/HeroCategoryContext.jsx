import { useState } from 'react';
import { HeroCategoryContext } from './heroCategoryContext';

export function HeroCategoryProvider({ children }) {
  const [fullHero, setFullHero] = useState(true);

  return (
    <HeroCategoryContext.Provider
      value={{ fullHero, setFullHero }}
    >
      {children}
    </HeroCategoryContext.Provider>
  );
}
