import { NavLink } from 'react-router';
import { FileText, LayoutTemplate, Settings, Users } from 'lucide-react';
import ThemeSwitch from '../ui/ThemeSwitch';
import useWorkspace from '../../hooks/useWorkspace';
import entryMark from '../../../assets/entry-mark.svg';

const LINKS = [
  { to: '/', label: 'Bills', icon: FileText },
  { to: '/templates', label: 'Templates', icon: LayoutTemplate },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/settings', label: 'Settings', icon: Settings },
];

// Every workspace page except the editors: a slim bar on top (links move to a tab bar at the
// bottom on a phone), the page title, its main action, then the content.
export default function AppShell({ title, actions, children, narrow = false }) {
  const { user } = useWorkspace();
  const business = user?.business;
  const namedBusiness = Boolean(business?.name);

  return (
    <div className="shell">
      <title>{`${title} · Invoice Maker`}</title>
      <header className="topbar">
        <div className="topbar__inner">
          <NavLink to="/" className="brand">
            {business?.logo ? (
              <span className="brand__logo" style={{ backgroundImage: `url("${business.logo}")` }} />
            ) : namedBusiness ? (
              <span className="brand__mark" aria-hidden="true">{business.name.slice(0, 1).toUpperCase()}</span>
            ) : (
              <img className="invoice-brand-mark" src={entryMark} width="31" height="31" alt="" />
            )}
            <span className="brand__name">{namedBusiness ? business.name : <>Invoice Maker<span className="brand__dot" aria-hidden="true">.</span></>}</span>
          </NavLink>
          <nav className="tabs" aria-label="Main">
            {LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `tabs__link${isActive ? ' is-active' : ''}`}>
                <Icon size={18} strokeWidth={1.8} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <ThemeSwitch compact className="topbar__theme" />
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
