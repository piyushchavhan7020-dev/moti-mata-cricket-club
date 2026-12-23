import { useState } from 'react';
import {
  Home,
  Trophy,
  UserCheck,
  Users,
  Shield,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react';
import { CLUB_IMAGES } from '../data/seedData';
import type { PageRoute } from '../types/club';
import { ClubImage } from './ClubImage';

interface HeaderProps {
  activeRoute: PageRoute;
  onNavigate: (
    route: PageRoute,
    options?: { sectionId?: string; playerId?: string; teamId?: string; adminTab?: string },
  ) => void;
  pendingCount: number;
}

export function Header({ activeRoute, onNavigate, pendingCount }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (route: PageRoute, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(route, sectionId ? { sectionId } : undefined);
  };

  return (
    <header className="sticky top-0 z-40 bg-navy-blue text-on-navy-blue border-b border-light-primary-container shadow-md">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-3 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
        >
          <ClubImage
            src={CLUB_IMAGES.logo}
            alt="Moti Mata Cricket Club Emblem"
            fallbackLabel="MMCC"
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-golden-yellow bg-light-surface-container-lowest shrink-0"
          />
          <div className="flex flex-col min-w-0">
            <span className="font-display text-title-md sm:text-headline-md text-golden-yellow tracking-wide uppercase leading-none truncate">
              MOTI MATA CRICKET CLUB
            </span>
            <span className="font-label text-label-sm text-light-on-primary-container tracking-wider uppercase mt-1 truncate">
              Together We Play, Together We Win
            </span>
          </div>
        </button>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-2 shrink-0" aria-label="Main Navigation">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer ${
              activeRoute === 'home'
                ? 'bg-golden-yellow text-on-golden-yellow'
                : 'text-on-navy-blue hover:bg-light-primary-container'
            }`}
          >
            <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('teams')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer ${
              activeRoute === 'teams' || activeRoute === 'team-detail'
                ? 'bg-golden-yellow text-on-golden-yellow'
                : 'text-on-navy-blue hover:bg-light-primary-container'
            }`}
          >
            <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Teams</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('home', 'tournament')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-on-navy-blue hover:bg-light-primary-container font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer"
          >
            <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Tournament</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('register')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer ${
              activeRoute === 'register'
                ? 'bg-golden-yellow text-on-golden-yellow'
                : 'text-on-navy-blue hover:bg-light-primary-container'
            }`}
          >
            <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Register</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('gallery')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer ${
              activeRoute === 'gallery'
                ? 'bg-golden-yellow text-on-golden-yellow'
                : 'text-on-navy-blue hover:bg-light-primary-container'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Player Gallery</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer ${
              activeRoute === 'admin'
                ? 'bg-golden-yellow text-on-golden-yellow border border-golden-yellow'
                : 'border border-golden-yellow text-golden-yellow hover:bg-golden-yellow hover:text-on-golden-yellow'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{activeRoute === 'admin' ? 'Admin Dashboard' : 'Admin Login'}</span>
            {activeRoute !== 'admin' && pendingCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-crimson-red text-on-crimson-red font-mono text-[11px] leading-none font-bold tabular-nums">
                {pendingCount}
              </span>
            )}
          </button>
        </nav>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          aria-label="Toggle Menu"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-primary-container text-on-navy-blue shrink-0 cursor-pointer"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-light-primary-container border-t border-navy-blue px-gutter-md py-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`w-full text-left px-4 py-2.5 rounded-full font-label text-label-lg cursor-pointer ${
              activeRoute === 'home'
                ? 'bg-golden-yellow text-on-golden-yellow'
                : 'text-on-navy-blue hover:bg-navy-blue'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNav('teams')}
            className={`w-full text-left px-4 py-2.5 rounded-full font-label text-label-lg cursor-pointer ${
              activeRoute === 'teams' || activeRoute === 'team-detail'
                ? 'bg-golden-yellow text-on-golden-yellow'
                : 'text-on-navy-blue hover:bg-navy-blue'
            }`}
          >
            Participating Teams
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', 'schedule')}
            className="w-full text-left px-4 py-2.5 rounded-full text-on-navy-blue hover:bg-navy-blue font-label text-label-lg cursor-pointer"
          >
            Tournament &amp; Schedule
          </button>
          <button
            type="button"
            onClick={() => handleNav('register')}
            className={`w-full text-left px-4 py-2.5 rounded-full font-label text-label-lg cursor-pointer ${
              activeRoute === 'register'
                ? 'bg-golden-yellow text-on-golden-yellow'
                : 'text-on-navy-blue hover:bg-navy-blue'
            }`}
          >
            Player Registration (₹401)
          </button>
          <button
            type="button"
            onClick={() => handleNav('gallery')}
            className={`w-full text-left px-4 py-2.5 rounded-full font-label text-label-lg cursor-pointer ${
              activeRoute === 'gallery'
                ? 'bg-golden-yellow text-on-golden-yellow'
                : 'text-on-navy-blue hover:bg-navy-blue'
            }`}
          >
            Player Gallery
          </button>
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`w-full text-left px-4 py-2.5 rounded-full font-label text-label-lg flex items-center justify-between cursor-pointer ${
              activeRoute === 'admin'
                ? 'bg-golden-yellow text-on-golden-yellow'
                : 'text-golden-yellow hover:bg-navy-blue'
            }`}
          >
            <span>{activeRoute === 'admin' ? 'Admin Dashboard' : 'Admin Login'}</span>
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-crimson-red text-on-crimson-red font-mono text-label-sm tabular-nums">
                {pendingCount} pending
              </span>
            )}
          </button>
        </div>
      )}
    </header>
  );
}
