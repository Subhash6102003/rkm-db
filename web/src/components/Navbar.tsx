import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Database, LogOut, Terminal, User } from 'lucide-react';
import { clearSession, getSavedSession, type AuthUser } from '../lib/auth';

const NAV_LINKS = [
  { to: '/', label: 'Overview', end: true },
  { to: '/pipeline', label: 'Live Pipeline' },
  { to: '/architecture', label: 'Architecture' },
  { to: '/subsystems', label: 'Subsystems' },
  { to: '/quickstart', label: 'Quickstart' },
];

export function Navbar() {
  const [user, setUser] = useState<AuthUser | null>(() => getSavedSession()?.user || null);
  const navigate = useNavigate();

  useEffect(() => {
    const sync = () => setUser(getSavedSession()?.user || null);
    window.addEventListener('rkmdb-auth-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('rkmdb-auth-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#09090b]/90 backdrop-blur-md">
      {/* Main Nav */}
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 h-14"
      >
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight text-white">
            <span className="flex h-6 w-6 items-center justify-center rounded border border-[#e5a952]/40 bg-[#e5a952]/10 text-[#e5a952]">
              <Database className="h-3.5 w-3.5" />
            </span>
            <span>RKMdb</span>
          </Link>
          <span className="hidden lg:inline-block rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] tracking-wider text-zinc-400">
            AI MEMORY ENGINE
          </span>
        </div>

        <div className="hidden md:flex items-center gap-6 text-xs font-medium">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `transition-snappy ${
                  isActive ? 'text-[#e5a952] font-semibold' : 'text-zinc-400 hover:text-white'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded border border-white/[0.12] bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#e5a952]/40 transition-snappy"
              >
                <User className="h-3.5 w-3.5 text-[#e5a952]" />
                <span className="max-w-[110px] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  clearSession();
                  navigate('/');
                }}
                aria-label="Sign out"
                className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-transparent px-2.5 py-1.5 text-xs text-zinc-400 hover:text-white hover:border-white/20 transition-snappy cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded border border-white/[0.12] bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-white/25 hover:text-white transition-snappy"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center gap-1.5 rounded bg-[#e5a952] px-3 py-1.5 text-xs font-semibold text-[#09090b] hover:bg-[#eab86c] transition-snappy"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Sign up</span>
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Mobile horizontal nav */}
      <div className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-white/[0.06] px-4 py-2 text-xs font-medium">
        {NAV_LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `whitespace-nowrap transition-snappy ${
                isActive ? 'text-[#e5a952] font-semibold' : 'text-zinc-400 hover:text-white'
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </div>
    </header>
  );
}
