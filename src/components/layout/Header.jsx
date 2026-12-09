import { useState } from 'react';
import NavBar from '@/components/layout/NavBar';
import TopBar from '@/components/layout/TopBar';
import '@/components/layout/Header.css';

function Header() {
  const [topbarHidden, setTopbarHidden] = useState(false);

  return (
    <div className={`site-header${topbarHidden ? ' site-header--topbar-hidden' : ''}`}>
      <TopBar hidden={topbarHidden} onHiddenChange={setTopbarHidden} />
      <NavBar />
    </div>
  );
}

export default Header;
