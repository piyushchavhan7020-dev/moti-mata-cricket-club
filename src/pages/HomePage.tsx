import { useState } from 'react';
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CheckCircle2,
  ClipboardEdit,
  Lock,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Phone,
  Trophy,
} from 'lucide-react';
import {
  CLUB_CONTACT_PHONE,
  CLUB_IMAGES,
  CLUB_WHATSAPP_URL,
  POINTS_TABLE,
  RECENT_RESULTS,
  TEAM_ACCENT_STYLES,
  TOURNAMENT_FEE,
  UPCOMING_MATCHES,
} from '../data/seedData';
import type { PageRoute, PlayerRecord, TeamRecord } from '../types/club';
import { ClubImage } from '../components/ClubImage';
import { TeamLogoCrest } from '../components/TeamBadge';

interface HomePageProps {
  players: PlayerRecord[];
  teams: TeamRecord[];
  totalRegisteredCount: number;
  onNavigate: (
    route: PageRoute,
    options?: { sectionId?: string; playerId?: string; teamId?: string; adminTab?: string },
  ) => void;
}

type TournamentTab = 'fixtures' | 'points' | 'leaders';

export function HomePage({ players, teams, totalRegisteredCount, onNavigate }: HomePageProps) {
  const [activeTab, setActiveTab] = useState<TournamentTab>('fixtures');

  const approvedPreview = players.filter((p) => p.approvalStatus === 'APPROVED').slice(0, 4);

  const scrollToSchedule = () => {
    const el = document.getElementById('schedule');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main className="flex-1">
      {/* Stadium Hero Welcome Banner */}
      <section className="relative bg-navy-blue text-on-navy-blue overflow-hidden">
        <ClubImage
          src={CLUB_IMAGES.stadiumHero}
          alt="Moti Mata Cricket Club Stadium under floodlights"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 flex flex-col gap-4">
            <span className="inline-flex items-center gap-2 self-start px-3.5 py-1 rounded-full bg-crimson-red text-on-crimson-red font-label text-label-sm uppercase tracking-wider">
              <Megaphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Season 2026 Registrations Open</span>
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-golden-yellow uppercase text-balance">
              MOTI MATA CRICKET CLUB
            </h1>
            <p className="font-headline text-headline-md text-on-navy-blue text-pretty max-w-2xl">
              &ldquo;TOGETHER WE PLAY, TOGETHER WE WIN&rdquo; — Official Premier Cricket Tournament, Player Portal &amp; Live Match Hub.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-golden-yellow text-on-golden-yellow font-label text-label-lg shadow-md hover:opacity-95 transition-opacity duration-state-change cursor-pointer"
              >
                <ClipboardEdit className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Register Player — ₹{TOURNAMENT_FEE}</span>
              </button>
              <button
                type="button"
                onClick={scrollToSchedule}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-lg shadow-md hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer"
              >
                <CalendarDays className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>View Match Schedule</span>
              </button>
            </div>
          </div>

          {/* Highlighted Fee & Quick Stats Card */}
          <div className="lg:col-span-4 bg-light-surface-container-lowest text-light-on-surface rounded-md border-2 border-golden-yellow p-6 shadow-lg flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
              <span className="font-title text-title-md text-navy-blue">Tournament Entry</span>
              <span className="px-3 py-1 rounded-full bg-success-green text-on-success-green font-label text-label-sm">
                OPEN
              </span>
            </div>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="font-display text-display-lg text-crimson-red tabular-nums">₹{TOURNAMENT_FEE}</span>
              <span className="font-label text-label-lg text-navy-blue bg-golden-yellow px-2.5 py-0.5 rounded">
                Per Player Only
              </span>
            </div>
            <ul className="flex flex-col gap-2 font-body text-body-md text-light-on-surface-variant">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-royal-blue shrink-0" aria-hidden="true" />
                <span>Official Club Jersey &amp; Custom Number</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-royal-blue shrink-0" aria-hidden="true" />
                <span>Digital Player ID Card &amp; QR Verification</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-royal-blue shrink-0" aria-hidden="true" />
                <span>Instant WhatsApp &amp; SMS Confirmation</span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-lg hover:bg-navy-blue transition-colors duration-state-change cursor-pointer"
            >
              <span>Start 4-Step Registration</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* About Club & Announcements */}
      <section
        id="about"
        className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section grid grid-cols-1 lg:grid-cols-12 gap-8"
      >
        <div className="lg:col-span-7 bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-royal-blue shrink-0" aria-hidden="true" />
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-navy-blue uppercase">
              About Moti Mata Cricket Club
            </h2>
          </div>
          <p className="font-body text-body-lg text-light-on-surface text-pretty">
            Founded on the values of <strong>Sports • Spirit • Success</strong>, Moti Mata Cricket Club unites talented cricketers from villages and towns across the region into a competitive, disciplined, and welcoming tournament league.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded bg-light-surface-container-low border border-light-outline-variant">
              <span className="font-headline text-headline-md text-royal-blue tabular-nums">
                {totalRegisteredCount}+
              </span>
              <p className="font-label text-label-sm text-light-on-surface-variant mt-1">Registered Players</p>
            </div>
            <div className="p-4 rounded bg-light-surface-container-low border border-light-outline-variant">
              <span className="font-headline text-headline-md text-navy-blue tabular-nums">
                {teams.length} Teams
              </span>
              <p className="font-label text-label-sm text-light-on-surface-variant mt-1">Premier League Squads</p>
            </div>
            <div className="p-4 rounded bg-light-surface-container-low border border-light-outline-variant">
              <span className="font-headline text-headline-md text-crimson-red tabular-nums">₹51,000</span>
              <p className="font-label text-label-sm text-light-on-surface-variant mt-1">Championship Prize Pool</p>
            </div>
          </div>
        </div>

        {/* Tournament Announcements */}
        <div
          id="tournament"
          className="lg:col-span-5 bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-sm overflow-hidden flex flex-col"
        >
          <header className="bg-navy-blue text-on-navy-blue px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BellRing className="w-5 h-5 text-golden-yellow shrink-0" aria-hidden="true" />
              <h3 className="font-title text-title-md">Tournament Updates</h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-golden-yellow text-on-golden-yellow font-label text-label-sm">
              LIVE
            </span>
          </header>
          <div className="p-5 flex flex-col gap-3">
            <div className="p-3.5 rounded bg-light-surface-container-low border border-light-outline-variant">
              <span className="font-label text-label-sm text-light-tertiary uppercase">Registration Deadline</span>
              <p className="font-title text-title-md text-navy-blue mt-0.5">Last Date: 10 January 2027</p>
              <p className="font-body text-body-md text-light-on-surface-variant text-balance">
                Complete ₹{TOURNAMENT_FEE} PhonePe payment &amp; submit UTR for jersey allotment.
              </p>
            </div>
            <div className="p-3.5 rounded bg-light-surface-container-low border border-light-outline-variant">
              <span className="font-label text-label-sm text-royal-blue uppercase">Opening Ceremony</span>
              <p className="font-title text-title-md text-navy-blue mt-0.5">Moti Mata Ground • 15 Jan 2027</p>
              <p className="font-body text-body-md text-light-on-surface-variant text-balance">
                All players must carry their Digital Player ID Card for ground entry.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Match Schedule, Points Table & Top Performers */}
      <section id="schedule" className="bg-light-surface-container-low border-y border-light-outline-variant py-section">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-navy-blue uppercase">
                Tournament Center
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Upcoming fixtures, live points table, match results, and season top performers.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Tournament Sections">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'fixtures'}
                onClick={() => setActiveTab('fixtures')}
                className={`px-4 py-2 rounded-full font-label text-label-lg transition-colors duration-state-change cursor-pointer ${
                  activeTab === 'fixtures'
                    ? 'bg-navy-blue text-on-navy-blue'
                    : 'bg-light-surface-container-lowest border border-light-outline-variant text-navy-blue hover:bg-light-surface-container'
                }`}
              >
                Match Schedule
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'points'}
                onClick={() => setActiveTab('points')}
                className={`px-4 py-2 rounded-full font-label text-label-lg transition-colors duration-state-change cursor-pointer ${
                  activeTab === 'points'
                    ? 'bg-navy-blue text-on-navy-blue'
                    : 'bg-light-surface-container-lowest border border-light-outline-variant text-navy-blue hover:bg-light-surface-container'
                }`}
              >
                Points Table
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'leaders'}
                onClick={() => setActiveTab('leaders')}
                className={`px-4 py-2 rounded-full font-label text-label-lg transition-colors duration-state-change cursor-pointer ${
                  activeTab === 'leaders'
                    ? 'bg-navy-blue text-on-navy-blue'
                    : 'bg-light-surface-container-lowest border border-light-outline-variant text-navy-blue hover:bg-light-surface-container'
                }`}
              >
                Top Performers
              </button>
            </div>
          </div>

          {/* Panel 1: Match Schedule & Results */}
          {activeTab === 'fixtures' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" role="tabpanel">
              <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-sm overflow-hidden">
                <header className="bg-navy-blue text-on-navy-blue px-5 py-3 flex items-center justify-between">
                  <h3 className="font-title text-title-md">Upcoming Matches</h3>
                  <span className="font-label text-label-sm text-golden-yellow">T20 Format</span>
                </header>
                <div className="divide-y divide-light-outline-variant">
                  {UPCOMING_MATCHES.map((m) => (
                    <div key={m.id} className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <span className="font-label text-label-sm text-royal-blue">
                          {m.label} • {m.dateTime}
                        </span>
                        <p className="font-title text-title-md text-navy-blue">{m.teams}</p>
                        <p className="font-body text-body-md text-light-on-surface-variant text-balance">{m.venue}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm shrink-0">
                        {m.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-sm overflow-hidden">
                <header className="bg-royal-blue text-on-royal-blue px-5 py-3 flex items-center justify-between">
                  <h3 className="font-title text-title-md">Recent Match Results</h3>
                  <span className="font-label text-label-sm text-on-royal-blue">Verified Scores</span>
                </header>
                <div className="divide-y divide-light-outline-variant">
                  {RECENT_RESULTS.map((r) => (
                    <div key={r.id} className="p-4 flex flex-col gap-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-label text-label-sm text-success-green">{r.stage}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-golden-yellow text-on-golden-yellow font-label text-label-sm">
                          {r.mom}
                        </span>
                      </div>
                      <p className="font-title text-title-md text-navy-blue">{r.summary}</p>
                      <p className="font-body text-body-md text-light-on-surface-variant">{r.margin}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Panel 2: Points Table */}
          {activeTab === 'points' && (
            <div
              role="tabpanel"
              className="w-full overflow-x-auto rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-sm"
            >
              <table className="w-full text-left border-collapse">
                <thead className="bg-navy-blue text-on-navy-blue">
                  <tr>
                    <th className="px-4 py-3 font-label text-label-sm uppercase">Pos</th>
                    <th className="px-4 py-3 font-label text-label-sm uppercase">Team</th>
                    <th className="px-4 py-3 font-label text-label-sm uppercase text-right">M</th>
                    <th className="px-4 py-3 font-label text-label-sm uppercase text-right">W</th>
                    <th className="px-4 py-3 font-label text-label-sm uppercase text-right">L</th>
                    <th className="px-4 py-3 font-label text-label-sm uppercase text-right">NRR</th>
                    <th className="px-4 py-3 font-label text-label-sm uppercase text-right">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {POINTS_TABLE.map((row) => (
                    <tr key={row.team} className="hover:bg-light-surface-container-low">
                      <td className="px-4 py-3 font-mono text-mono-md font-bold text-navy-blue tabular-nums">
                        {row.pos}
                      </td>
                      <td className="px-4 py-3 font-title text-title-md text-navy-blue whitespace-nowrap">
                        {row.team}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{row.played}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{row.won}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{row.lost}</td>
                      <td
                        className={`px-4 py-3 text-right font-mono text-mono-md tabular-nums ${
                          row.nrr.startsWith('-')
                            ? 'text-crimson-red'
                            : Number.parseFloat(row.nrr) >= 0.5
                              ? 'text-success-green'
                              : 'text-light-on-surface-variant'
                        }`}
                      >
                        {row.nrr}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-mono-md font-bold text-royal-blue tabular-nums">
                        {row.pts}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Panel 3: Top Performers */}
          {activeTab === 'leaders' && (
            <div role="tabpanel" className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <button
                type="button"
                onClick={() => onNavigate('gallery', { playerId: 'MMCC-PL-045' })}
                className="text-left bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-5 shadow-sm flex items-center gap-4 hover:border-royal-blue transition-colors cursor-pointer"
              >
                <ClubImage
                  src={CLUB_IMAGES.playerRohit}
                  alt="Rohit Patel"
                  fallbackLabel="RP"
                  className="w-16 h-16 rounded-full object-cover border-2 border-golden-yellow shrink-0"
                />
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-golden-yellow text-on-golden-yellow font-label text-label-sm">
                    TOP BATSMAN
                  </span>
                  <h3 className="font-title text-title-lg text-navy-blue mt-1">Rohit Patel</h3>
                  <p className="font-mono text-mono-md text-royal-blue tabular-nums">248 Runs • SR 146.7</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('gallery', { playerId: 'MMCC-PL-018' })}
                className="text-left bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-5 shadow-sm flex items-center gap-4 hover:border-royal-blue transition-colors cursor-pointer"
              >
                <ClubImage
                  src={CLUB_IMAGES.playerVikram}
                  alt="Vikram Jadeja"
                  fallbackLabel="VJ"
                  className="w-16 h-16 rounded-full object-cover border-2 border-royal-blue shrink-0"
                />
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-sm">
                    TOP BOWLER
                  </span>
                  <h3 className="font-title text-title-lg text-navy-blue mt-1">Vikram Jadeja</h3>
                  <p className="font-mono text-mono-md text-royal-blue tabular-nums">11 Wickets • Econ 5.8</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('gallery', { playerId: 'MMCC-PL-010' })}
                className="text-left bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-5 shadow-sm flex items-center gap-4 hover:border-royal-blue transition-colors cursor-pointer"
              >
                <ClubImage
                  src={CLUB_IMAGES.playerArjun}
                  alt="Arjun Rathod"
                  fallbackLabel="AR"
                  className="w-16 h-16 rounded-full object-cover border-2 border-crimson-red shrink-0"
                />
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-navy-blue text-golden-yellow font-label text-label-sm">
                    MVP / ALL-ROUNDER
                  </span>
                  <h3 className="font-title text-title-lg text-navy-blue mt-1">Arjun Rathod</h3>
                  <p className="font-mono text-mono-md text-royal-blue tabular-nums">162 Runs • 7 Wickets</p>
                </div>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Participating Teams Section */}
      <section
        id="teams"
        className="relative bg-slate-950 text-white py-section overflow-hidden border-y border-golden-yellow/35"
      >
        <ClubImage
          src={CLUB_IMAGES.stadiumHero}
          alt="Cricket stadium floodlights backdrop"
          className="absolute inset-0 w-full h-full object-cover opacity-20"
        />
        <div className="relative max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-golden-yellow uppercase tracking-[0.18em]">
                Participating Teams
              </span>
              <h2 className="font-display text-headline-lg-mobile md:text-headline-lg text-white uppercase tracking-wide">
                MORGAON CRICKET LEAGUE – OUR TEAMS
              </h2>
              <p className="font-body text-body-md text-slate-300">
                Explore all {teams.length} registered Morgaon franchise squads, owners, captains, and jersey designs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('teams')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-golden-yellow text-navy-blue font-label text-label-lg font-bold hover:opacity-95 transition-opacity cursor-pointer"
            >
              <span>View All {teams.length} Teams</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {teams.map((team, idx) => {
              const accent = TEAM_ACCENT_STYLES[team.accentKey] ?? TEAM_ACCENT_STYLES.royal;
              return (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => onNavigate('team-detail', { teamId: team.id })}
                  className={`text-left rounded-md border ${accent.borderClass} bg-slate-900/85 backdrop-blur-sm p-4 shadow-md flex flex-col gap-3 hover:-translate-y-0.5 hover:bg-slate-900 transition-all cursor-pointer`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <TeamLogoCrest
                      name={team.name}
                      shortCode={team.shortCode}
                      accentKey={team.accentKey}
                      logoDataUrl={team.logoDataUrl}
                      sizeClass="w-11 h-11"
                    />
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold tabular-nums ${accent.badgeBgClass} ${accent.badgeTextClass}`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 min-w-0">
                    <h3 className="font-title text-title-md text-white truncate">{team.name}</h3>
                    <p className="font-body text-label-sm text-slate-300 truncate">
                      Owner: <strong className="text-golden-yellow">{team.ownerName}</strong>
                    </p>
                  </div>
                  <span className="mt-auto inline-flex items-center gap-1 font-label text-label-sm text-sky-300">
                    <span>View Team Details</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Approved Player Gallery Preview */}
      <section className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-navy-blue uppercase">
              Approved Player Gallery
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Official squad members with verified jerseys and Digital Player ID cards.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-navy-blue text-on-navy-blue font-label text-label-lg hover:bg-royal-blue transition-colors duration-state-change cursor-pointer"
          >
            <span>View Full Gallery &amp; ID Cards</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {approvedPreview.map((player) => (
            <article
              key={player.id}
              className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-sm overflow-hidden flex flex-col"
            >
              <ClubImage
                src={player.photo}
                alt={player.name}
                fallbackLabel={player.name}
                className="w-full h-56 object-cover"
              />
              <div className="p-4 flex-1 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-title text-title-md text-navy-blue truncate">{player.name}</h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-golden-yellow text-on-golden-yellow font-mono text-mono-md font-bold tabular-nums shrink-0">
                    #{player.jerseyNum}
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {player.role} • {player.experience.replace(' Years', ' Yrs').replace('+ Yrs', ' Yrs')} Exp
                </p>
              </div>
              <footer className="px-4 py-3 bg-light-surface-container-low border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => onNavigate('gallery', { playerId: player.id })}
                  className="w-full inline-flex items-center justify-center py-2 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-sm hover:bg-navy-blue transition-colors duration-state-change cursor-pointer"
                >
                  View Profile
                </button>
              </footer>
            </article>
          ))}
        </div>
      </section>

      {/* Contact Us & WhatsApp Section */}
      <section id="contact" className="bg-light-surface-container-low border-t border-light-outline-variant py-section">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col gap-3">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-navy-blue uppercase">
              Contact Moti Mata Cricket Club
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              Need help with registration, jersey numbers, or tournament rules? Reach our club desk directly on WhatsApp or visit the ground office.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={CLUB_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-success-green text-on-success-green font-label text-label-lg shadow-sm hover:opacity-95 transition-opacity duration-state-change"
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>WhatsApp Club Desk ({CLUB_CONTACT_PHONE})</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-navy-blue text-navy-blue font-label text-label-lg hover:bg-navy-blue hover:text-on-navy-blue transition-colors duration-state-change cursor-pointer"
              >
                <Lock className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Admin Portal</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-6 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-royal-blue shrink-0" aria-hidden="true" />
              <span className="font-body text-body-md text-navy-blue">
                Moti Mata Cricket Ground, Main Stadium Road
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-royal-blue shrink-0" aria-hidden="true" />
              <span className="font-mono text-mono-md text-navy-blue tabular-nums">{CLUB_CONTACT_PHONE}</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-royal-blue shrink-0" aria-hidden="true" />
              <span className="font-body text-body-md text-navy-blue">contact@motimatacricketclub.in</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
