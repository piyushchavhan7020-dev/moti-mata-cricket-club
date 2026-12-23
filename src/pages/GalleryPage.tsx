import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  FileEdit,
  IdCard,
  Printer,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { CLUB_IMAGES } from '../data/seedData';
import type { PlayerRecord, PlayerRole, ProfileUpdateRequest } from '../types/club';
import { formatNowTimestamp } from '../utils/storage';
import { ClubImage } from '../components/ClubImage';
import { QrMatrixSvg } from '../components/QrMatrixSvg';

interface GalleryPageProps {
  players: PlayerRecord[];
  initialSelectedPlayerId?: string;
  onSubmitUpdateRequest: (req: ProfileUpdateRequest) => void;
}

export function GalleryPage({
  players,
  initialSelectedPlayerId,
  onSubmitUpdateRequest,
}: GalleryPageProps) {
  const approvedPlayers = useMemo(
    () => players.filter((p) => p.approvalStatus === 'APPROVED'),
    [players],
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | PlayerRole>('All');
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedPlayerId || approvedPlayers[0]?.id || '',
  );
  const [idFeedback, setIdFeedback] = useState<string>('');
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [updateField, setUpdateField] = useState('Jersey Size');
  const [updateValue, setUpdateValue] = useState('');
  const [updateNote, setUpdateNote] = useState('');

  useEffect(() => {
    if (
      initialSelectedPlayerId &&
      approvedPlayers.some((p) => p.id === initialSelectedPlayerId)
    ) {
      setSelectedId(initialSelectedPlayerId);
    }
  }, [initialSelectedPlayerId, approvedPlayers]);

  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return approvedPlayers.filter((p) => {
      const matchRole = roleFilter === 'All' || p.role === roleFilter;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.regId.toLowerCase().includes(q) ||
        p.jerseyNum.includes(q);
      return matchRole && matchQuery;
    });
  }, [approvedPlayers, searchQuery, roleFilter]);

  const selectedPlayer = useMemo(() => {
    return (
      approvedPlayers.find((p) => p.id === selectedId) ||
      filteredPlayers[0] ||
      approvedPlayers[0] ||
      null
    );
  }, [approvedPlayers, filteredPlayers, selectedId]);

  const handleDownloadPdf = () => {
    setIdFeedback('Opening print-ready Digital ID Card PDF view...');
    window.setTimeout(() => {
      window.print();
    }, 100);
  };

  const handleSendUpdateRequest = () => {
    if (!selectedPlayer || !updateValue.trim()) return;
    onSubmitUpdateRequest({
      id: `req-${Date.now()}`,
      playerId: selectedPlayer.id,
      playerName: selectedPlayer.name,
      field: updateField,
      requestedChange: updateValue.trim(),
      note: updateNote.trim(),
      status: 'OPEN',
      createdAt: formatNowTimestamp(),
    });
    setUpdateValue('');
    setUpdateNote('');
    setShowUpdateModal(false);
    setIdFeedback('Profile update request sent to Admin for review.');
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-8 flex flex-col gap-8">
      {/* Search & Role Filter Bar */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-light-surface-container-lowest p-5 rounded-md border border-light-outline-variant shadow-sm">
        <div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-navy-blue uppercase">
            Official Player Gallery
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Select any approved player to inspect their Public Profile &amp; Digital Player Identity Card.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search player or ID..."
              aria-label="Search player or ID"
              className="rounded-full border border-light-outline-variant pl-9 pr-4 py-2 text-body-md focus:border-royal-blue focus:outline-none"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'All' | PlayerRole)}
            aria-label="Filter by role"
            className="rounded-full border border-light-outline-variant px-4 py-2 text-body-md bg-light-surface-container-lowest focus:border-royal-blue focus:outline-none"
          >
            <option value="All">All Roles</option>
            <option value="Batsman">Batsman</option>
            <option value="Bowler">Bowler</option>
            <option value="Wicket Keeper">Wicket Keeper</option>
            <option value="All-Rounder">All-Rounder</option>
          </select>
        </div>
      </section>

      {/* Split View: Approved Gallery Grid + Selected Player Profile & Digital ID Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Approved Players Grid */}
        <section className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {filteredPlayers.length === 0 ? (
            <div className="sm:col-span-2 bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-8 text-center flex flex-col items-center gap-2">
              <Search className="w-8 h-8 text-light-on-surface-variant" aria-hidden="true" />
              <p className="font-title text-title-md text-navy-blue">No matching players found</p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Try clearing your search or selecting &ldquo;All Roles&rdquo;.
              </p>
            </div>
          ) : (
            filteredPlayers.map((player) => {
              const isSelected = selectedPlayer?.id === player.id;
              return (
                <article
                  key={player.id}
                  className={`bg-light-surface-container-lowest rounded-md border shadow-sm overflow-hidden flex flex-col transition-colors ${
                    isSelected ? 'border-2 border-royal-blue' : 'border-light-outline-variant'
                  }`}
                >
                  <ClubImage
                    src={player.photo}
                    alt={player.name}
                    fallbackLabel={player.name}
                    className="w-full h-48 object-cover"
                  />
                  <div className="p-4 flex-1 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-title text-title-md text-navy-blue truncate">
                        {player.name}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-golden-yellow text-on-golden-yellow font-mono text-mono-md font-bold tabular-nums shrink-0">
                        #{player.jerseyNum}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {player.role} • {player.experience}
                    </p>
                  </div>
                  <footer className="px-4 py-3 bg-light-surface-container-low border-t border-light-outline-variant">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(player.id);
                        setIdFeedback('');
                      }}
                      className={`w-full py-2 rounded-full font-label text-label-sm transition-colors duration-state-change cursor-pointer ${
                        isSelected
                          ? 'bg-navy-blue text-on-navy-blue'
                          : 'bg-royal-blue text-on-royal-blue hover:bg-navy-blue'
                      }`}
                    >
                      {isSelected ? 'Viewing Profile' : 'View Profile'}
                    </button>
                  </footer>
                </article>
              );
            })
          )}
        </section>

        {/* Right: Individual Player Profile & Digital ID Card */}
        {selectedPlayer && (
          <section className="lg:col-span-6 flex flex-col gap-6">
            {/* Public Profile Card */}
            <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-sm overflow-hidden">
              <header className="bg-navy-blue text-on-navy-blue px-6 py-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <IdCard className="w-5 h-5 text-golden-yellow shrink-0" aria-hidden="true" />
                  <h2 className="font-title text-title-lg">Player Public Profile</h2>
                </div>
                <span className="px-3 py-1 rounded-full bg-success-green text-on-success-green font-label text-label-sm">
                  APPROVED
                </span>
              </header>

              <div className="p-6 flex flex-col gap-5">
                <div className="flex items-center gap-4">
                  <ClubImage
                    src={selectedPlayer.photo}
                    alt={`${selectedPlayer.name} Portrait`}
                    fallbackLabel={selectedPlayer.name}
                    className="w-24 h-24 rounded-md object-cover border-2 border-golden-yellow shrink-0"
                  />
                  <div className="flex flex-col gap-1 min-w-0">
                    <h3 className="font-headline text-headline-md text-navy-blue uppercase truncate">
                      {selectedPlayer.name}
                    </h3>
                    <p className="font-mono text-mono-md text-royal-blue tabular-nums break-all">
                      Player ID: {selectedPlayer.id} • Reg: {selectedPlayer.regId}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="px-2.5 py-0.5 rounded-full bg-navy-blue text-on-navy-blue font-label text-label-sm">
                        {selectedPlayer.role}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-success-green text-on-success-green font-label text-label-sm">
                        Payment: {selectedPlayer.paymentStatus}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-body-md">
                  <div className="p-3 rounded bg-light-surface-container-low">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Jersey Name
                    </span>
                    <p className="font-title text-title-md text-navy-blue truncate">
                      {selectedPlayer.jerseyName}
                    </p>
                  </div>
                  <div className="p-3 rounded bg-light-surface-container-low">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Jersey Number
                    </span>
                    <p className="font-mono text-title-md font-bold text-light-tertiary tabular-nums">
                      #{selectedPlayer.jerseyNum}
                    </p>
                  </div>
                  <div className="p-3 rounded bg-light-surface-container-low">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Jersey Size
                    </span>
                    <p className="font-title text-title-md text-navy-blue">
                      {selectedPlayer.jerseySize}
                    </p>
                  </div>
                  <div className="p-3 rounded bg-light-surface-container-low">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Experience
                    </span>
                    <p className="font-body text-body-md text-navy-blue font-semibold">
                      {selectedPlayer.experience}
                    </p>
                  </div>
                  <div className="p-3 rounded bg-light-surface-container-low">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Batting Style
                    </span>
                    <p className="font-body text-body-md text-navy-blue font-semibold">
                      {selectedPlayer.battingStyle}
                    </p>
                  </div>
                  <div className="p-3 rounded bg-light-surface-container-low">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Bowling Style
                    </span>
                    <p className="font-body text-body-md text-navy-blue font-semibold">
                      {selectedPlayer.bowlingStyle}
                    </p>
                  </div>
                  <div className="p-3 rounded bg-light-surface-container-low">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Village / City
                    </span>
                    <p className="font-body text-body-md text-navy-blue font-semibold">
                      {selectedPlayer.village}
                    </p>
                  </div>
                  <div className="p-3 rounded bg-light-surface-container-low col-span-2">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Date of Birth
                    </span>
                    <p className="font-mono text-mono-md text-navy-blue tabular-nums">
                      {selectedPlayer.dob}
                    </p>
                  </div>
                </div>

                {/* Public Privacy Notice */}
                <div className="p-3 rounded bg-light-secondary-container/40 border border-royal-blue/30 flex items-start gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-royal-blue mt-0.5 shrink-0" aria-hidden="true" />
                  <p className="font-body text-label-sm text-navy-blue">
                    <strong>Public Profile Privacy:</strong> Aadhaar Card, Mobile, WhatsApp, Email, Full Address, Emergency Contact, and Payment Transaction IDs are strictly hidden from public view and accessible only to authorised administrators.
                  </p>
                </div>
              </div>
            </article>

            {/* Digital Player Identity Card */}
            <article
              id="printable-id-card"
              className="bg-navy-blue text-on-navy-blue rounded-md border-2 border-golden-yellow p-6 shadow-md flex flex-col gap-4"
            >
              <div className="flex items-center justify-between border-b border-light-primary-container pb-3 gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ClubImage
                    src={CLUB_IMAGES.logo}
                    alt="Club Crest"
                    fallbackLabel="MMCC"
                    className="w-10 h-10 rounded-full object-cover border border-golden-yellow shrink-0"
                  />
                  <div className="min-w-0">
                    <h3 className="font-headline text-title-lg text-golden-yellow uppercase leading-none">
                      Digital Player Identity Card
                    </h3>
                    <span className="font-label text-label-sm text-light-on-primary-container">
                      Season 2026 • Official Squad Member
                    </span>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-golden-yellow text-on-golden-yellow font-mono text-title-md font-bold tabular-nums shrink-0">
                  #{selectedPlayer.jerseyNum}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <ClubImage
                    src={selectedPlayer.photo}
                    alt={`${selectedPlayer.name} ID Photo`}
                    fallbackLabel={selectedPlayer.name}
                    className="w-20 h-24 rounded object-cover border-2 border-golden-yellow shrink-0"
                  />
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="font-headline text-headline-md text-on-navy-blue uppercase truncate">
                      {selectedPlayer.name}
                    </span>
                    <span className="font-label text-label-lg text-golden-yellow">
                      {selectedPlayer.role} • Size {selectedPlayer.jerseySize}
                    </span>
                    <span className="font-mono text-mono-md text-light-on-primary-container tabular-nums">
                      ID: {selectedPlayer.id}
                    </span>
                  </div>
                </div>

                {/* Deterministic Verification QR Code */}
                <div className="bg-light-surface-container-lowest p-2 rounded flex flex-col items-center gap-1 shrink-0">
                  <QrMatrixSvg
                    value={`${selectedPlayer.id}|${selectedPlayer.regId}|${selectedPlayer.name}`}
                    className="w-20 h-20 text-navy-blue"
                    ariaLabel={`Verification QR for ${selectedPlayer.name}`}
                  />
                  <span className="font-mono text-label-sm text-navy-blue">VERIFY ID</span>
                </div>
              </div>

              <div className="no-print flex flex-wrap items-center gap-3 pt-2 border-t border-light-primary-container">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-golden-yellow text-on-golden-yellow font-label text-label-sm font-bold hover:opacity-95 transition-opacity cursor-pointer"
                >
                  <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Download PDF ID Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowUpdateModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary-container text-on-navy-blue font-label text-label-sm hover:bg-royal-blue transition-colors cursor-pointer"
                >
                  <FileEdit className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Request Profile Update</span>
                </button>
              </div>
              {idFeedback && (
                <p className="no-print font-label text-label-sm text-golden-yellow flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{idFeedback}</span>
                </p>
              )}
            </article>
          </section>
        )}
      </div>

      {/* Request Profile Update Modal */}
      {showUpdateModal && selectedPlayer && (
        <div
          className="fixed inset-0 z-50 bg-navy-blue/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="updateModalTitle"
        >
          <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-xl max-w-md w-full overflow-hidden">
            <header className="bg-navy-blue text-on-navy-blue px-5 py-3.5 flex items-center justify-between">
              <h3 id="updateModalTitle" className="font-title text-title-md">
                Request Profile Update
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowUpdateModal(false)}
                className="text-on-navy-blue hover:text-golden-yellow cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>
            <div className="p-5 flex flex-col gap-4">
              <p className="font-body text-body-md text-light-on-surface-variant">
                Request a correction for <strong className="text-navy-blue">{selectedPlayer.name}</strong> ({selectedPlayer.id}). The club admin will review and apply approved edits.
              </p>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-navy-blue">Field to Update</span>
                <select
                  value={updateField}
                  onChange={(e) => setUpdateField(e.target.value)}
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-md bg-light-surface-container-lowest focus:border-royal-blue focus:outline-none"
                >
                  <option value="Jersey Size">Jersey Size</option>
                  <option value="Jersey Name">Jersey Name</option>
                  <option value="Village / City">Village / City</option>
                  <option value="Player Role">Player Role</option>
                  <option value="Bowling Style">Bowling Style</option>
                  <option value="Mobile Number">Mobile Number</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-navy-blue">Requested New Value</span>
                <input
                  type="text"
                  value={updateValue}
                  onChange={(e) => setUpdateValue(e.target.value)}
                  placeholder="e.g. XL"
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-navy-blue">Note (Optional)</span>
                <textarea
                  rows={2}
                  value={updateNote}
                  onChange={(e) => setUpdateNote(e.target.value)}
                  placeholder="Reason for change"
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                />
              </label>
              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowUpdateModal(false)}
                  className="px-4 py-2 rounded-full border border-light-outline-variant text-navy-blue font-label text-label-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSendUpdateRequest}
                  disabled={!updateValue.trim()}
                  className="px-5 py-2 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-sm hover:bg-navy-blue disabled:opacity-50 cursor-pointer"
                >
                  Send to Admin
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
