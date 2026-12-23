import { useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  CloudUpload,
  Edit3,
  Plus,
  Shirt,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { TEAM_ACCENT_STYLES } from '../data/seedData';
import type {
  PlayerRole,
  TeamAccentKey,
  TeamRecord,
  TeamRosterPlayer,
} from '../types/club';
import { compressImageFile } from '../utils/imageCompress';
import {
  deriveShortCode,
  sanitizeJerseyInput,
  slugifyTeamId,
  validateJerseyNumber,
} from '../utils/storage';
import { TeamJerseyPreview, TeamLogoCrest } from './TeamBadge';

interface AdminTeamsPanelProps {
  teams: TeamRecord[];
  isAdminAuthed: boolean;
  dbSynced: boolean;
  onAddTeam: (team: TeamRecord) => Promise<void>;
  onUpdateTeam: (teamId: string, updates: Partial<Omit<TeamRecord, 'id' | 'players'>>) => Promise<void>;
  onDeleteTeam: (teamId: string) => Promise<void>;
  onAddRosterPlayer: (teamId: string, player: TeamRosterPlayer) => Promise<void>;
  onRemoveRosterPlayer: (teamId: string, playerId: string) => Promise<void>;
  onSeedTeamsToDb: () => Promise<void>;
  onToast: (msg: string) => void;
}

const ACCENT_KEYS = Object.keys(TEAM_ACCENT_STYLES) as TeamAccentKey[];

export function AdminTeamsPanel({
  teams,
  isAdminAuthed,
  dbSynced,
  onAddTeam,
  onUpdateTeam,
  onDeleteTeam,
  onAddRosterPlayer,
  onRemoveRosterPlayer,
  onSeedTeamsToDb,
  onToast,
}: AdminTeamsPanelProps) {
  const [selectedTeamId, setSelectedTeamId] = useState<string>(teams[0]?.id ?? '');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Team create/edit form state
  const [formName, setFormName] = useState('');
  const [formOwner, setFormOwner] = useState('');
  const [formCaptain, setFormCaptain] = useState('');
  const [formViceCaptain, setFormViceCaptain] = useState('');
  const [formAccent, setFormAccent] = useState<TeamAccentKey>('royal');
  const [formTagline, setFormTagline] = useState('');
  const [formLogoData, setFormLogoData] = useState<string | undefined>(undefined);
  const [formJerseyData, setFormJerseyData] = useState<string | undefined>(undefined);

  // Roster add player state
  const [playerName, setPlayerName] = useState('');
  const [playerJersey, setPlayerJersey] = useState('');
  const [playerRole, setPlayerRole] = useState<PlayerRole>('Batsman');
  const [playerErr, setPlayerErr] = useState('');

  const activeTeam = teams.find((t) => t.id === selectedTeamId) ?? teams[0] ?? null;

  const openCreateForm = () => {
    setErrorMsg('');
    setEditingTeamId(null);
    setFormName('');
    setFormOwner('');
    setFormCaptain('');
    setFormViceCaptain('');
    setFormAccent('royal');
    setFormTagline('');
    setFormLogoData(undefined);
    setFormJerseyData(undefined);
    setShowAddForm(true);
  };

  const openEditForm = (team: TeamRecord) => {
    setErrorMsg('');
    setEditingTeamId(team.id);
    setFormName(team.name);
    setFormOwner(team.ownerName);
    setFormCaptain(team.captainName);
    setFormViceCaptain(team.viceCaptainName);
    setFormAccent(team.accentKey);
    setFormTagline(team.tagline);
    setFormLogoData(team.logoDataUrl);
    setFormJerseyData(team.jerseyDataUrl);
    setShowAddForm(true);
  };

  const handleImagePick = async (
    e: ChangeEvent<HTMLInputElement>,
    setter: (data: string | undefined) => void,
    maxDim: number,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, maxDim, 0.82);
      setter(compressed);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to process image.');
    }
  };

  const handleTeamFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formOwner.trim()) {
      setErrorMsg('Team Name and Owner Name are mandatory.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      if (editingTeamId) {
        await onUpdateTeam(editingTeamId, {
          name: formName.trim(),
          shortCode: deriveShortCode(formName),
          ownerName: formOwner.trim(),
          captainName: formCaptain.trim(),
          viceCaptainName: formViceCaptain.trim(),
          accentKey: formAccent,
          tagline: formTagline.trim(),
          logoDataUrl: formLogoData ?? '',
          jerseyDataUrl: formJerseyData ?? '',
        });
        onToast(`Updated team "${formName.trim()}".`);
      } else {
        const baseId = slugifyTeamId(formName);
        const uniqueId = teams.some((t) => t.id === baseId)
          ? `${baseId}-${Date.now().toString().slice(-4)}`
          : baseId;
        const newTeam: TeamRecord = {
          id: uniqueId,
          name: formName.trim(),
          shortCode: deriveShortCode(formName),
          ownerName: formOwner.trim(),
          captainName: formCaptain.trim(),
          viceCaptainName: formViceCaptain.trim(),
          accentKey: formAccent,
          tagline: formTagline.trim() || 'Official Morgaon Cricket League Franchise',
          logoDataUrl: formLogoData,
          jerseyDataUrl: formJerseyData,
          sortOrder: teams.length + 1,
          players: [],
        };
        await onAddTeam(newTeam);
        setSelectedTeamId(newTeam.id);
        onToast(`Added new team "${newTeam.name}".`);
      }
      setShowAddForm(false);
      setEditingTeamId(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save team.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickImageUpload = async (
    teamId: string,
    field: 'logoDataUrl' | 'jerseyDataUrl',
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const compressed = await compressImageFile(file, field === 'logoDataUrl' ? 280 : 420, 0.82);
      await onUpdateTeam(teamId, { [field]: compressed });
      onToast(
        field === 'logoDataUrl'
          ? 'Team logo updated and synced.'
          : 'Team jersey image updated and synced.',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleAddPlayerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTeam) return;
    if (!playerName.trim()) {
      setPlayerErr('Enter player name.');
      return;
    }
    const jerseyCheck = validateJerseyNumber(playerJersey);
    if (!jerseyCheck.valid) {
      setPlayerErr(jerseyCheck.error || 'Enter a valid jersey number (0–999).');
      return;
    }
    setBusy(true);
    setPlayerErr('');
    try {
      const newPlayer: TeamRosterPlayer = {
        id: `rp-${Date.now()}`,
        name: playerName.trim(),
        jerseyNum: jerseyCheck.normalized,
        role: playerRole,
      };
      await onAddRosterPlayer(activeTeam.id, newPlayer);
      setPlayerName('');
      setPlayerJersey('');
      onToast(`Added ${newPlayer.name} (#${newPlayer.jerseyNum}) to ${activeTeam.name}.`);
    } catch (err) {
      setPlayerErr(err instanceof Error ? err.message : 'Could not add player.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteConfirm = async (teamId: string) => {
    const target = teams.find((t) => t.id === teamId);
    setBusy(true);
    try {
      await onDeleteTeam(teamId);
      setConfirmDeleteId(null);
      if (selectedTeamId === teamId) {
        setSelectedTeamId(teams.find((t) => t.id !== teamId)?.id ?? '');
      }
      onToast(`Deleted team "${target?.name ?? teamId}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete team.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section role="tabpanel" className="flex flex-col gap-6">
      {/* Toolbar */}
      <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-title text-title-lg text-navy-blue">
            Morgaon Cricket League — Team Management
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Add/edit teams, upload logos &amp; jerseys, and manage squad players with jersey numbers 0–999.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {isAdminAuthed && !dbSynced && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onSeedTeamsToDb();
                  onToast('All 10 teams synced to the Firestore database.');
                } catch (err) {
                  setErrorMsg(err instanceof Error ? err.message : 'Database sync failed.');
                } finally {
                  setBusy(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-royal-blue text-royal-blue font-label text-label-sm hover:bg-light-secondary-container/40 cursor-pointer disabled:opacity-50"
            >
              <CloudUpload className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Sync All Teams to DB</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-sm font-bold hover:bg-navy-blue transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Add New Team</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-md bg-light-error-container text-light-on-error-container border border-crimson-red font-body text-body-md flex items-center gap-2"
        >
          <AlertCircle className="w-5 h-5 text-crimson-red shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Split Workspace: Teams List + Selected Team Editor & Roster */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: All Teams List */}
        <div className="lg:col-span-5 bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-sm overflow-hidden">
          <header className="bg-navy-blue text-on-navy-blue px-5 py-3 flex items-center justify-between">
            <h3 className="font-title text-title-md">Teams ({teams.length})</h3>
            <span className="font-label text-label-sm text-golden-yellow">
              {dbSynced ? 'Firestore Live' : 'Local Preview'}
            </span>
          </header>
          <div className="divide-y divide-light-outline-variant max-h-[600px] overflow-y-auto">
            {teams.map((team) => {
              const isSelected = activeTeam?.id === team.id;
              return (
                <div
                  key={team.id}
                  className={`p-3.5 flex items-center gap-3 transition-colors ${
                    isSelected ? 'bg-light-secondary-container/45' : 'hover:bg-light-surface-container-low'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedTeamId(team.id)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <TeamLogoCrest
                      name={team.name}
                      shortCode={team.shortCode}
                      accentKey={team.accentKey}
                      logoDataUrl={team.logoDataUrl}
                      sizeClass="w-11 h-11"
                    />
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-navy-blue truncate">{team.name}</p>
                      <p className="font-body text-label-sm text-light-on-surface-variant truncate">
                        Owner: {team.ownerName} · {team.players.length} Players
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Edit ${team.name}`}
                      onClick={() => openEditForm(team)}
                      className="p-2 rounded-full text-navy-blue hover:bg-light-surface-container cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${team.name}`}
                      onClick={() => setConfirmDeleteId(team.id)}
                      className="p-2 rounded-full text-crimson-red hover:bg-light-error-container cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Team Details, Logo/Jersey Upload & Roster Management */}
        {activeTeam && (
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Media & Info Card */}
            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-5 shadow-sm flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant pb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <TeamLogoCrest
                    name={activeTeam.name}
                    shortCode={activeTeam.shortCode}
                    accentKey={activeTeam.accentKey}
                    logoDataUrl={activeTeam.logoDataUrl}
                    sizeClass="w-14 h-14"
                  />
                  <div className="min-w-0">
                    <h3 className="font-headline text-headline-md text-navy-blue uppercase truncate">
                      {activeTeam.name}
                    </h3>
                    <p className="font-body text-label-sm text-light-on-surface-variant">
                      Owner: <strong className="text-navy-blue">{activeTeam.ownerName}</strong> · C:{' '}
                      {activeTeam.captainName || 'TBA'} · VC: {activeTeam.viceCaptainName || 'TBA'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openEditForm(activeTeam)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-navy-blue text-navy-blue font-label text-label-sm hover:bg-navy-blue hover:text-on-navy-blue transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Edit Details</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Quick Logo Upload */}
                <div className="p-4 rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col items-center gap-3 text-center">
                  <span className="font-label text-label-sm text-navy-blue">Team Logo</span>
                  <TeamLogoCrest
                    name={activeTeam.name}
                    shortCode={activeTeam.shortCode}
                    accentKey={activeTeam.accentKey}
                    logoDataUrl={activeTeam.logoDataUrl}
                    sizeClass="w-20 h-20"
                  />
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-sm cursor-pointer hover:bg-navy-blue">
                      <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        className="hidden"
                        disabled={busy}
                        onChange={(e) => handleQuickImageUpload(activeTeam.id, 'logoDataUrl', e)}
                      />
                    </label>
                    {activeTeam.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => onUpdateTeam(activeTeam.id, { logoDataUrl: '' })}
                        className="px-3 py-1.5 rounded-full border border-crimson-red text-crimson-red font-label text-label-sm cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick Jersey Upload */}
                <div className="p-4 rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col items-center gap-3 text-center">
                  <span className="font-label text-label-sm text-navy-blue flex items-center gap-1">
                    <Shirt className="w-3.5 h-3.5" aria-hidden="true" />
                    Team Jersey Image
                  </span>
                  <TeamJerseyPreview
                    name={activeTeam.name}
                    shortCode={activeTeam.shortCode}
                    accentKey={activeTeam.accentKey}
                    jerseyDataUrl={activeTeam.jerseyDataUrl}
                    sampleNumber={activeTeam.players[0]?.jerseyNum ?? '45'}
                    compact
                  />
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-navy-blue text-on-navy-blue font-label text-label-sm cursor-pointer hover:bg-royal-blue">
                      <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Upload Jersey</span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        className="hidden"
                        disabled={busy}
                        onChange={(e) => handleQuickImageUpload(activeTeam.id, 'jerseyDataUrl', e)}
                      />
                    </label>
                    {activeTeam.jerseyDataUrl && (
                      <button
                        type="button"
                        onClick={() => onUpdateTeam(activeTeam.id, { jerseyDataUrl: '' })}
                        className="px-3 py-1.5 rounded-full border border-crimson-red text-crimson-red font-label text-label-sm cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Squad Roster Manager */}
            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-sm overflow-hidden">
              <header className="bg-royal-blue text-on-royal-blue px-5 py-3 flex items-center justify-between">
                <h3 className="font-title text-title-md">
                  {activeTeam.name} — Squad Roster ({activeTeam.players.length})
                </h3>
                <span className="font-label text-label-sm">Jersey #0–999</span>
              </header>

              {/* Add Player Form */}
              <form
                onSubmit={handleAddPlayerSubmit}
                className="p-4 bg-light-surface-container-low border-b border-light-outline-variant flex flex-col gap-2"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    placeholder="Player Name"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="sm:col-span-5 rounded border border-light-outline-variant bg-white px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={3}
                    placeholder="Jersey (0–999)"
                    value={playerJersey}
                    onChange={(e) => setPlayerJersey(sanitizeJerseyInput(e.target.value))}
                    className="sm:col-span-2 rounded border border-light-outline-variant bg-white px-3 py-2 text-body-md font-mono tabular-nums focus:border-royal-blue focus:outline-none"
                  />
                  <select
                    value={playerRole}
                    onChange={(e) => setPlayerRole(e.target.value as PlayerRole)}
                    className="sm:col-span-3 rounded border border-light-outline-variant bg-white px-2.5 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  >
                    <option value="Batsman">Batsman</option>
                    <option value="Bowler">Bowler</option>
                    <option value="Wicket Keeper">Wicket Keeper</option>
                    <option value="All-Rounder">All-Rounder</option>
                  </select>
                  <button
                    type="submit"
                    disabled={busy}
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 rounded bg-navy-blue text-on-navy-blue font-label text-label-sm hover:bg-royal-blue cursor-pointer disabled:opacity-50"
                  >
                    <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
                {playerErr && (
                  <p className="font-label text-label-sm text-crimson-red">{playerErr}</p>
                )}
              </form>

              <div className="divide-y divide-light-outline-variant">
                {activeTeam.players.length === 0 ? (
                  <p className="p-5 text-center text-light-on-surface-variant font-body text-body-md">
                    No players in this team yet.
                  </p>
                ) : (
                  activeTeam.players.map((rp) => (
                    <div
                      key={rp.id}
                      className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-light-surface-container-low/60"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-title-md font-bold text-royal-blue tabular-nums w-12 shrink-0">
                          #{rp.jerseyNum}
                        </span>
                        <div className="min-w-0">
                          <p className="font-title text-title-md text-navy-blue truncate">
                            {rp.name}
                          </p>
                          <p className="font-label text-label-sm text-light-on-surface-variant">
                            {rp.role}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateTeam(activeTeam.id, { captainName: rp.name })}
                          className={`px-2.5 py-1 rounded text-[11px] font-label font-semibold cursor-pointer ${
                            activeTeam.captainName.toLowerCase() === rp.name.toLowerCase()
                              ? 'bg-golden-yellow text-navy-blue'
                              : 'border border-light-outline-variant text-navy-blue hover:bg-light-surface-container'
                          }`}
                        >
                          C
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateTeam(activeTeam.id, { viceCaptainName: rp.name })}
                          className={`px-2.5 py-1 rounded text-[11px] font-label font-semibold cursor-pointer ${
                            activeTeam.viceCaptainName.toLowerCase() === rp.name.toLowerCase()
                              ? 'bg-royal-blue text-white'
                              : 'border border-light-outline-variant text-navy-blue hover:bg-light-surface-container'
                          }`}
                        >
                          VC
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${rp.name}`}
                          onClick={() => onRemoveRosterPlayer(activeTeam.id, rp.id)}
                          className="p-1.5 rounded-full text-crimson-red hover:bg-light-error-container cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Team Modal */}
      {showAddForm && (
        <div
          className="fixed inset-0 z-50 bg-navy-blue/65 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <header className="bg-navy-blue text-on-navy-blue px-5 py-3.5 flex items-center justify-between sticky top-0 z-10">
              <h3 className="font-title text-title-md">
                {editingTeamId ? 'Edit Team Details' : 'Add New Team'}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowAddForm(false)}
                className="text-on-navy-blue hover:text-golden-yellow cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>

            <form onSubmit={handleTeamFormSubmit} className="p-5 flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-navy-blue">
                  <span className="text-crimson-red">*</span> Team Name
                </span>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Morgaon Challengers"
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-navy-blue">
                    <span className="text-crimson-red">*</span> Owner Name
                  </span>
                  <input
                    type="text"
                    required
                    value={formOwner}
                    onChange={(e) => setFormOwner(e.target.value)}
                    placeholder="Owner full name"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-navy-blue">Accent Color</span>
                  <select
                    value={formAccent}
                    onChange={(e) => setFormAccent(e.target.value as TeamAccentKey)}
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md bg-white focus:border-royal-blue focus:outline-none"
                  >
                    {ACCENT_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {TEAM_ACCENT_STYLES[key].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-navy-blue">Captain Name</span>
                  <input
                    type="text"
                    value={formCaptain}
                    onChange={(e) => setFormCaptain(e.target.value)}
                    placeholder="Captain name"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-navy-blue">Vice-Captain Name</span>
                  <input
                    type="text"
                    value={formViceCaptain}
                    onChange={(e) => setFormViceCaptain(e.target.value)}
                    placeholder="Vice-captain name"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-navy-blue">Team Tagline</span>
                <input
                  type="text"
                  maxLength={140}
                  value={formTagline}
                  onChange={(e) => setFormTagline(e.target.value)}
                  placeholder="Short motto for the team banner"
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5 p-3 rounded border border-dashed border-royal-blue bg-light-surface-container-low cursor-pointer">
                  <span className="font-label text-label-sm text-navy-blue">Team Logo (Optional)</span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    className="text-[11px]"
                    onChange={(e) => handleImagePick(e, setFormLogoData, 280)}
                  />
                  {formLogoData && (
                    <span className="text-[11px] font-label text-success-green">Logo ready</span>
                  )}
                </label>

                <label className="flex flex-col gap-1.5 p-3 rounded border border-dashed border-royal-blue bg-light-surface-container-low cursor-pointer">
                  <span className="font-label text-label-sm text-navy-blue">Jersey Image (Optional)</span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    className="text-[11px]"
                    onChange={(e) => handleImagePick(e, setFormJerseyData, 420)}
                  />
                  {formJerseyData && (
                    <span className="text-[11px] font-label text-success-green">Jersey ready</span>
                  )}
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 rounded-full border border-light-outline-variant text-navy-blue font-label text-label-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-sm font-bold hover:bg-navy-blue cursor-pointer disabled:opacity-50"
                >
                  {editingTeamId ? 'Save Changes' : 'Create Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-50 bg-navy-blue/65 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface-container-lowest rounded-md border border-crimson-red shadow-xl max-w-sm w-full p-5 flex flex-col gap-4">
            <h3 className="font-title text-title-lg text-navy-blue">Delete Team?</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              This will remove{' '}
              <strong className="text-navy-blue">
                {teams.find((t) => t.id === confirmDeleteId)?.name}
              </strong>{' '}
              and its player roster from the Participating Teams page.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-full border border-light-outline-variant text-navy-blue font-label text-label-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDeleteConfirm(confirmDeleteId)}
                className="px-4 py-2 rounded-full bg-crimson-red text-on-crimson-red font-label text-label-sm font-bold cursor-pointer disabled:opacity-50"
              >
                Delete Team
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
