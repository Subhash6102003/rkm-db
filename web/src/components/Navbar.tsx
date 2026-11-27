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
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#07080b]/90 backdrop-blur-xl">
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 h-15"
      >
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-white">
            <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#d49b4b]/40 bg-[#d49b4b]/10 text-[#d49b4b]">
              <Database className="h-3.5 w-3.5" />
            </span>
            <span className="font-semibold tracking-[-0.02em]">RKMdb</span>
          </Link>
          <span className="hidden lg:inline-flex items-center gap-1.5 rounded border border-white/[0.08] bg-[#0e1015] px-2 py-0.5 font-mono text-[10px] tracking-wider text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-[#5da88a]" />
            6-IN-1 MEMORY ENGINE
          </span>
        </div>

        <div className="hidden md:flex items-center gap-7 text-xs font-medium">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `relative py-1 transition-snappy ${
                  isActive ? 'text-white font-semibold' : 'text-zinc-400 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{link.label}</span>
                  <span
                    className={`absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#d49b4b] transition-transform duration-200 origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </>
              )}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] bg-[#0e1015] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#8b7bb8]/50 transition-snappy"
              >
                <User className="h-3.5 w-3.5 text-[#a99bd0]" />
                <span className="max-w-[110px] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  clearSession();
                  navigate('/');
                }}
                aria-label="Sign out"
                className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-transparent px-2.5 py-1.5 text-xs text-zinc-400 hover:text-white hover:border-white/25 transition-snappy cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-md border border-white/[0.12] bg-[#0e1015] px-3.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-white/25 hover:text-white transition-snappy"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#d49b4b] px-3.5 py-1.5 text-xs font-semibold text-[#07080b] hover:bg-[#e0ae65] transition-snappy"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Sign up</span>
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Mobile horizontal nav */}
      <div className="flex md:hidden items-center gap-5 overflow-x-auto border-t border-white/[0.06] px-4 py-2 text-xs font-medium">
        {NAV_LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `whitespace-nowrap transition-snappy ${
                isActive ? 'text-[#d49b4b] font-semibold' : 'text-zinc-400 hover:text-white'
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
