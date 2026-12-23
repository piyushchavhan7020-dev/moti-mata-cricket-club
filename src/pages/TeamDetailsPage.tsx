import {
  ArrowLeft,
  Crown,
  Shield,
  Shirt,
  Star,
  Users,
} from 'lucide-react';
import { CLUB_IMAGES, TEAM_ACCENT_STYLES } from '../data/seedData';
import type { TeamRecord } from '../types/club';
import { ClubImage } from '../components/ClubImage';
import { TeamJerseyPreview, TeamLogoCrest } from '../components/TeamBadge';

interface TeamDetailsPageProps {
  team: TeamRecord | undefined;
  onBack: () => void;
  onManageInAdmin: () => void;
}

export function TeamDetailsPage({ team, onBack, onManageInAdmin }: TeamDetailsPageProps) {
  if (!team) {
    return (
      <main className="flex-1 bg-slate-950 text-white py-20 px-4">
        <div className="max-w-xl mx-auto text-center flex flex-col items-center gap-4">
          <Shield className="w-12 h-12 text-golden-yellow" aria-hidden="true" />
          <h1 className="font-display text-headline-lg uppercase">Team Not Found</h1>
          <p className="font-body text-body-md text-slate-300">
            This team may have been removed or renamed by the club administrator.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-golden-yellow text-navy-blue font-label text-label-lg font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Back to Participating Teams</span>
          </button>
        </div>
      </main>
    );
  }

  const accent = TEAM_ACCENT_STYLES[team.accentKey] ?? TEAM_ACCENT_STYLES.royal;
  const sampleJersey = team.players[0]?.jerseyNum ?? '18';

  const isCaptain = (name: string) =>
    Boolean(team.captainName) &&
    name.trim().toLowerCase() === team.captainName.trim().toLowerCase();
  const isViceCaptain = (name: string) =>
    Boolean(team.viceCaptainName) &&
    name.trim().toLowerCase() === team.viceCaptainName.trim().toLowerCase();

  return (
    <main className="flex-1 bg-slate-950 text-white">
      {/* Stadium Accent Banner */}
      <section className="relative overflow-hidden border-b border-white/15">
        <ClubImage
          src={CLUB_IMAGES.stadiumHero}
          alt={`${team.name} stadium backdrop`}
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-gradient-to-br ${accent.gradientClass} opacity-85`}
        />

        <div className="relative max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-10 md:py-14 flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/35 border border-white/25 text-white font-label text-label-sm hover:bg-black/55 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>All Participating Teams</span>
            </button>

            <button
              type="button"
              onClick={onManageInAdmin}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-golden-yellow text-navy-blue font-label text-label-sm font-bold hover:opacity-95 transition-opacity cursor-pointer"
            >
              <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Edit in Admin Panel</span>
            </button>
          </div>

          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            <TeamLogoCrest
              name={team.name}
              shortCode={team.shortCode}
              accentKey={team.accentKey}
              logoDataUrl={team.logoDataUrl}
              sizeClass="w-28 h-28 md:w-32 md:h-32"
            />
            <div className="flex flex-col gap-2 min-w-0">
              <span className="font-mono text-label-sm text-golden-yellow uppercase tracking-[0.16em]">
                Morgaon Cricket League · {team.shortCode}
              </span>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg uppercase leading-none text-white text-balance">
                {team.name}
              </h1>
              {team.tagline && (
                <p className="font-body text-body-lg text-white/90 max-w-2xl">
                  {team.tagline}
                </p>
              )}
            </div>
          </div>

          {/* Leadership Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="rounded-lg bg-black/35 border border-white/20 p-4 flex items-center gap-3 backdrop-blur-sm">
              <Crown className="w-6 h-6 text-golden-yellow shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="block font-label text-label-sm text-white/75">Team Owner</span>
                <span className="block font-title text-title-md text-white truncate">
                  {team.ownerName}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-black/35 border border-white/20 p-4 flex items-center gap-3 backdrop-blur-sm">
              <Star className="w-6 h-6 text-golden-yellow shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="block font-label text-label-sm text-white/75">Captain</span>
                <span className="block font-title text-title-md text-white truncate">
                  {team.captainName || 'To Be Announced'}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-black/35 border border-white/20 p-4 flex items-center gap-3 backdrop-blur-sm">
              <Shield className="w-6 h-6 text-golden-yellow shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="block font-label text-label-sm text-white/75">Vice-Captain</span>
                <span className="block font-title text-title-md text-white truncate">
                  {team.viceCaptainName || 'To Be Announced'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content: Squad Roster + Team Jersey Design */}
      <section className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Roster Table */}
        <div className="lg:col-span-8 bg-slate-900/90 rounded-xl border border-white/15 shadow-xl overflow-hidden">
          <header className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-golden-yellow shrink-0" aria-hidden="true" />
              <h2 className="font-headline text-headline-md uppercase">Official Team Squad</h2>
            </div>
            <span className="font-mono text-label-sm text-golden-yellow tabular-nums">
              {team.players.length} Registered Player{team.players.length === 1 ? '' : 's'}
            </span>
          </header>

          {team.players.length === 0 ? (
            <div className="p-10 text-center text-slate-300 font-body text-body-md">
              No players have been added to this squad yet. Administrators can add players from the Team Management panel.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-950/80 border-b border-white/10">
                  <tr>
                    <th className="px-5 py-3 font-label text-label-sm text-golden-yellow uppercase">
                      Jersey #
                    </th>
                    <th className="px-5 py-3 font-label text-label-sm text-slate-300 uppercase">
                      Player Name
                    </th>
                    <th className="px-5 py-3 font-label text-label-sm text-slate-300 uppercase">
                      Role
                    </th>
                    <th className="px-5 py-3 font-label text-label-sm text-slate-300 uppercase text-right">
                      Tag
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {team.players.map((p) => {
                    const cap = isCaptain(p.name);
                    const vc = !cap && isViceCaptain(p.name);
                    return (
                      <tr key={p.id} className="hover:bg-white/5 transition-colors">
                        <td className="px-5 py-3.5 font-mono text-title-md font-bold text-golden-yellow tabular-nums whitespace-nowrap">
                          #{p.jerseyNum}
                        </td>
                        <td className="px-5 py-3.5 font-title text-title-md text-white whitespace-nowrap">
                          {p.name}
                        </td>
                        <td className="px-5 py-3.5 font-body text-body-md text-slate-300 whitespace-nowrap">
                          {p.role}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap font-label text-label-sm">
                          {cap ? (
                            <span className="px-2.5 py-0.5 rounded bg-golden-yellow text-navy-blue font-bold">
                              Captain
                            </span>
                          ) : vc ? (
                            <span className="px-2.5 py-0.5 rounded bg-white/15 text-golden-yellow font-semibold">
                              Vice-Captain
                            </span>
                          ) : (
                            <span className="text-slate-400">Squad</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Team Jersey Design Showcase */}
        <aside className="lg:col-span-4 bg-slate-900/90 rounded-xl border border-white/15 shadow-xl p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
            <Shirt className="w-5 h-5 text-golden-yellow shrink-0" aria-hidden="true" />
            <h2 className="font-headline text-headline-md uppercase">Team Jersey Design</h2>
          </div>

          <TeamJerseyPreview
            name={team.name}
            shortCode={team.shortCode}
            accentKey={team.accentKey}
            jerseyDataUrl={team.jerseyDataUrl}
            sampleNumber={sampleJersey}
          />

          <div className="flex flex-col gap-1.5 text-body-md text-slate-300">
            <p>
              <strong className="text-white">Primary Theme:</strong> {accent.label}
            </p>
            <p>
              <strong className="text-white">Jersey Numbers:</strong> Supports 0–999 (1 to 3 digits)
            </p>
            <p className="text-label-sm text-slate-400 pt-1">
              {team.jerseyDataUrl
                ? 'Official custom jersey artwork uploaded by club administration.'
                : 'Preview styled in official franchise colors. Admins can upload a custom jersey photo anytime.'}
            </p>
          </div>
        </aside>
      </section>
    </main>
  );
}
