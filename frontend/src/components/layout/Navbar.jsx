import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import { useAuth } from '../../hooks/useAuth';

export default function Navbar() {
  const { status } = useAuth();
  const loggedIn = status === 'authenticated';

  return (
    <header className="sticky top-0 z-20 border-b border-hairline bg-canvas">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2" aria-label="n8nSync home">
          <img src="/favicon.png" alt="" className="h-6 w-6" />
          <span className="text-sm font-semibold tracking-tight text-ink">n8nSync</span>
        </Link>
        <nav className="flex items-center gap-2">
          {loggedIn ? (
            <Button as={Link} to="/dashboard" variant="primary" size="sm">
              Dashboard
            </Button>
          ) : (
            <>
              <Button as={Link} to="/login" variant="ghost" size="sm">
                Log in
              </Button>
              <Button as={Link} to="/signup" variant="primary" size="sm">
                Get Started
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
