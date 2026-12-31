import { NavLink, Link, Outlet } from 'react-router-dom';
import Logo from './Logo.jsx';
import { menu } from '../menu.js';

// Спільний каркас робочих сторінок: меню зліва, вміст справа
export default function Layout() {
  return (
    <div className="layout">
      <aside className="sidebar">
        <Logo />
        <nav className="sidebar-menu" aria-label="Меню">
          {menu.map((item) => (
            <NavLink key={item.path} to={item.path}>{item.title}</NavLink>
          ))}
        </nav>
        <Link className="sidebar-exit" to="/">Вийти</Link>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
