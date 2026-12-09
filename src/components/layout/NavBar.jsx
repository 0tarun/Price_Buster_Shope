import { NavLink } from 'react-router-dom';
import CategoryMenu from '@/components/layout/CategoryMenu';
import SearchBox from '@/components/layout/SearchBox';
import '@/components/layout/NavBar.css';

const navLinks = [
  { label: 'New arrivals', to: '/new' },
  { label: "Today's deals", to: '/deals' },
  { label: 'Help & support', to: '/help' },
];

function NavBar() {
  return (
    <nav className="navbar" aria-label="Main navigation">
      <div className="navbar__inner">
        <CategoryMenu />
        <SearchBox />
        <div className="navbar__links">
          {navLinks.map(({ label, to }) => (
            <NavLink
              key={label}
              to={to}
              className={({ isActive }) => (isActive ? 'navbar__link navbar__link--active' : 'navbar__link')}
            >
              {label}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}

export default NavBar;
