import { Link } from 'react-router';
import AppShell from '../components/layout/AppShell';

export default function NotFoundPage() {
  return (
    <AppShell title="Page not found">
      <p className="muted">
        There&apos;s nothing at this address. <Link to="/">Go to your bills</Link>.
      </p>
    </AppShell>
  );
}
