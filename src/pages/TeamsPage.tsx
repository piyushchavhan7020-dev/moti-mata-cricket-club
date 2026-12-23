import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Crown,
  Search,
  Shield,
  Users,
} from 'lucide-react';
import { CLUB_IMAGES, TEAM_ACCENT_STYLES } from '../data/seedData';
import type { TeamRecord } from '../types/club';
import { ClubImage } from '../components/ClubImage';
import { TeamJerseyPreview, TeamLogoCrest } from '../components/TeamBadge';

interface TeamsPageProps {
  teams: TeamRecord[];
  onSelectTeam: (teamId: string) => void;
  onGoToAdminTeams: () => void;
}

export function TeamsPage({ teams, onSelectTeam, onGoToAdminTeams }: TeamsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        t.captainName.toLowerCase().includes(q) ||
        t.shortCode.toLowerCase().includes(q),
    );
  }, [teams, searchQuery]);

  return (
    <main className="flex-1 flex flex-col">
      {/* Cricket Stadium-Inspired Hero Banner */}
      <section className="relative bg-slate-950 text-white overflow-hidden border-b border-golden-yellow/40">
        <ClubImage
          src={CLUB_IMAGES.stadiumHero}
          alt="Morgaon Cricket League Stadium under floodlights"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-navy-blue/85 via-navy-blue/75 to-slate-950/95"
        />
        <div className="relative max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-12 md:py-16 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="flex flex-col gap-3 max-w-3xl">
            <span className="font-label text-label-sm uppercase tracking-[0.18em] text-golden-yellow">
              Participating Teams · Season 2026
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-white uppercase text-balance">
              MORGAON CRICKET LEAGUE – OUR TEAMS
            </h1>
            <p className="font-body text-body-lg text-light-on-primary-container max-w-2xl text-pretty">
              Explore all {teams.length} official franchise squads competing for the championship trophy. Select any team to view its full roster, jersey design, captain, vice-captain, and jersey numbers.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search team or owner..."
                aria-label="Search participating teams"
                className="w-full sm:w-64 rounded-full bg-white/10 border border-white/25 pl-9 pr-4 py-2.5 text-body-md text-white placeholder:text-slate-300 focus:border-golden-yellow focus:outline-none backdrop-blur-sm"
              />
            </div>
            <button
              type="button"
              onClick={onGoToAdminTeams}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-golden-yellow text-navy-blue font-label text-label-sm font-bold whitespace-nowrap hover:opacity-95 transition-opacity cursor-pointer"
            >
              <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Manage Teams</span>
            </button>
          </div>
        </div>
      </section>

      {/* Participating Teams Grid with Stadium Backdrop */}
      <section className="relative flex-1 bg-slate-950 overflow-hidden py-section">
        <ClubImage
          src={CLUB_IMAGES.stadiumHero}
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-navy-blue/80 to-slate-950/95 pointer-events-none"
        />

        <div className="relative max-w-7xl mx-auto px-gutter-md lg:px-page-margin">
          {filteredTeams.length === 0 ? (
            <div className="bg-slate-900/90 border border-white/15 rounded-xl p-12 text-center flex flex-col items-center gap-3 text-white">
              <Search className="w-9 h-9 text-golden-yellow" aria-hidden="true" />
              <h2 className="font-title text-title-lg">No matching teams found</h2>
              <p className="font-body text-body-md text-slate-300">
                Try another team name or owner name.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-1 px-5 py-2 rounded-full bg-golden-yellow text-navy-blue font-label text-label-sm font-bold cursor-pointer"
              >
                Show All Teams
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2 gap-6">
              {filteredTeams.map((team, idx) => {
                const accent = TEAM_ACCENT_STYLES[team.accentKey] ?? TEAM_ACCENT_STYLES.royal;
                const sampleJersey = team.players[0]?.jerseyNum ?? String(idx + 1);
                return (
                  <article
                    key={team.id}
                    className={`group relative rounded-xl overflow-hidden border ${accent.borderClass} bg-slate-900/85 backdrop-blur-sm shadow-xl ${accent.glowClass} transition-transform duration-200 hover:-translate-y-1 flex flex-col`}
                  >
                    {/* Gradient accent header band */}
                    <div
                      className={`h-2 w-full bg-gradient-to-r ${accent.gradientClass}`}
                      aria-hidden="true"
                    />

                    <div className="p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5 flex-1">
                      {/* Team Logo Crest */}
                      <TeamLogoCrest
                        name={team.name}
                        shortCode={team.shortCode}
                        accentKey={team.accentKey}
                        logoDataUrl={team.logoDataUrl}
                        sizeClass="w-20 h-20 sm:w-24 sm:h-24"
                      />

                      {/* Core Team Metadata */}
                      <div className="flex-1 min-w-0 flex flex-col gap-1.5 text-white">
                        <div className="flex items-center gap-2 text-label-sm font-mono text-golden-yellow/90 tabular-nums">
                          <span>TEAM {String(idx + 1).padStart(2, '0')}</span>
                          <span aria-hidden="true">·</span>
                          <span>{team.shortCode}</span>
                        </div>
                        <h2 className="font-display text-headline-md md:text-[28px] uppercase leading-tight tracking-wide truncate">
                          {team.name}
                        </h2>
                        <div className="flex items-center gap-2 text-body-md text-slate-200">
                          <Crown className="w-4 h-4 text-golden-yellow shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            Owner: <strong className="text-white">{team.ownerName}</strong>
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label-sm text-slate-300 pt-1">
                          {team.captainName && (
                            <span className="truncate">C: {team.captainName}</span>
                          )}
                          {team.captainName && <span aria-hidden="true">·</span>}
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            {team.players.length} Players
                          </span>
                        </div>
                      </div>

                      {/* Compact Team Jersey Preview */}
                      <div className="hidden sm:flex shrink-0">
                        <TeamJerseyPreview
                          name={team.name}
                          shortCode={team.shortCode}
                          accentKey={team.accentKey}
                          jerseyDataUrl={team.jerseyDataUrl}
                          sampleNumber={sampleJersey}
                          compact
                        />
                      </div>
                    </div>

                    {/* Footer Action Bar */}
                    <div className="px-6 py-4 bg-slate-950/70 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                      <p className="font-body text-label-sm text-slate-300 truncate max-w-[260px]">
                        {team.tagline || 'Official Morgaon Cricket League Franchise'}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectTeam(team.id)}
                        className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-label text-label-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${accent.buttonClass}`}
                      >
                        <span>View Team Details</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
