import { Phone } from 'lucide-react';
import { CLUB_CONTACT_PHONE, CLUB_WHATSAPP_URL } from '../data/seedData';
import type { PageRoute } from '../types/club';

interface FooterProps {
  variant?: PageRoute;
  onNavigate?: (route: PageRoute, options?: { sectionId?: string }) => void;
}

export function Footer({ variant = 'home', onNavigate }: FooterProps) {
  return (
    <footer className="bg-navy-blue text-on-navy-blue border-t border-light-primary-container">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-6 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap justify-center md:justify-start">
          <span className="font-headline text-title-md text-golden-yellow">Moti Mata Cricket Club</span>
          <span className="text-light-on-primary-container" aria-hidden="true">|</span>
          <span className="font-body text-body-md text-light-on-primary-container">Sports • Spirit • Success</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {variant === 'home' && onNavigate && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('home', { sectionId: 'contact' })}
                className="px-3 py-1.5 rounded-full bg-crimson-red text-on-crimson-red font-label text-label-sm hover:opacity-90 transition-opacity cursor-pointer"
              >
                YouTube
              </button>
              <button
                type="button"
                onClick={() => onNavigate('home', { sectionId: 'contact' })}
                className="px-3 py-1.5 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-sm hover:opacity-90 transition-opacity cursor-pointer"
              >
                Facebook
              </button>
              <button
                type="button"
                onClick={() => onNavigate('home', { sectionId: 'contact' })}
                className="px-3 py-1.5 rounded-full bg-light-primary-container text-on-navy-blue font-label text-label-sm hover:bg-royal-blue transition-colors cursor-pointer"
              >
                Instagram
              </button>
            </>
          )}
          <a
            href={CLUB_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-golden-yellow text-on-golden-yellow font-label text-label-sm font-bold tabular-nums hover:opacity-95 transition-opacity"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {variant === 'admin' ? `Admin WhatsApp: ${CLUB_CONTACT_PHONE}` : `Contact: ${CLUB_CONTACT_PHONE}`}
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
