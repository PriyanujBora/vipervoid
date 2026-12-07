import { NavLink } from 'react-router';
import { FileText, LayoutTemplate, Settings, Users } from 'lucide-react';
import useWorkspace from '../../hooks/useWorkspace';

const LINKS = [
  { to: '/', label: 'Bills', icon: FileText },
  { to: '/templates', label: 'Templates', icon: LayoutTemplate },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/settings', label: 'Settings', icon: Settings },
];

// Sub-navigation inside the unified vipervoid workspace (links move to a bottom tab bar on phones).
export default function AppShell({ title, actions, children, narrow = false }) {
  const { user } = useWorkspace();
  const business = user?.business;
  const namedBusiness = Boolean(business?.name);

  return (
    <div className="shell">
      <title>{`${title} · vipervoid`}</title>
      <header className="topbar">
        <div className="topbar__inner">
          <nav className="tabs" aria-label="Main">
            {LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `tabs__link${isActive ? ' is-active' : ''}`}>
                <Icon size={17} strokeWidth={1.8} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          {namedBusiness && (
            <NavLink to="/settings" className="brand brand--subtle">
              {business?.logo ? (
                <span className="brand__logo" style={{ backgroundImage: `url("${business.logo}")` }} />
              ) : (
                <span className="brand__mark" aria-hidden="true">{business.name.slice(0, 1).toUpperCase()}</span>
              )}
              <span className="brand__name">{business.name}</span>
            </NavLink>
          )}
        </div>
      </header>
      <main className={`content${narrow ? ' content--narrow' : ''}`}>
        <div className="content__head">
          <h1 className="content__title">{title}</h1>
          {actions && <div className="content__actions">{actions}</div>}
        </div>
        {children}
      </main>
    </div>
  );
}
