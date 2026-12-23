import { useMemo, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Copy,
  ImagePlus,
  Lock,
  Phone,
  QrCode,
  ScanLine,
  Trophy,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  CLUB_CONTACT_PHONE,
  CLUB_IMAGES,
  CLUB_WHATSAPP_URL,
  PAYMENT_RECIPIENT,
  TOURNAMENT_FEE,
} from '../data/seedData';
import type { PageRoute, PlayerRecord, PlayerRole } from '../types/club';
import {
  copyToClipboard,
  formatDisplayDate,
  formatNowTimestamp,
  jerseyNumbersMatch,
  sanitizeJerseyInput,
  validateJerseyNumber,
} from '../utils/storage';
import { ClubImage } from '../components/ClubImage';

interface RegistrationPageProps {
  existingPlayers: PlayerRecord[];
  restrictDuplicateJerseyNumbers: boolean;
  onSubmitRegistration: (player: PlayerRecord) => void;
  onNavigate: (
    route: PageRoute,
    options?: { sectionId?: string; playerId?: string; teamId?: string; adminTab?: string },
  ) => void;
}

const STEP_META = [
  { num: 1, label: 'Player Details', title: 'Step 1: Personal Details' },
  { num: 2, label: 'Photo & Aadhaar', title: 'Step 2: Player Photo & Identity' },
  { num: 3, label: 'Cricket & Jersey', title: 'Step 3: Cricket & Jersey Details' },
  { num: 4, label: 'Payment (₹401)', title: 'Step 4: Payment (₹401 PhonePe)' },
] as const;

const PAYMENT_MODES = [
  { value: 'PhonePe', label: 'PhonePe' },
  { value: 'Google Pay', label: 'Google Pay' },
  { value: 'Paytm / UPI', label: 'Paytm / UPI' },
  { value: 'Card / NetBanking', label: 'Card / NetBank' },
];

export function RegistrationPage({
  existingPlayers,
  restrictDuplicateJerseyNumbers,
  onSubmitRegistration,
  onNavigate,
}: RegistrationPageProps) {
  const [step, setStep] = useState<number>(1);
  const [formError, setFormError] = useState<string>('');
  const [qrFeedback, setQrFeedback] = useState<string>('');
  const [showUtrSection, setShowUtrSection] = useState<boolean>(false);
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    regId: string;
    utr: string;
    name: string;
    jerseyNum: string;
  } | null>(null);

  // Step 1: Personal Details
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [mobile, setMobile] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [village, setVillage] = useState('');
  const [taluka, setTaluka] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');

  // Step 2: Photos & Aadhaar
  const [passportPreview, setPassportPreview] = useState<string>(CLUB_IMAGES.playerRohit);
  const [hasCustomPassport, setHasCustomPassport] = useState(false);
  const [fullPhotoPreview, setFullPhotoPreview] = useState<string>(CLUB_IMAGES.playerArjun);
  const [hasCustomFullPhoto, setHasCustomFullPhoto] = useState(false);
  const [aadhaarFrontName, setAadhaarFrontName] = useState('');
  const [aadhaarFrontData, setAadhaarFrontData] = useState<string | undefined>(undefined);
  const [aadhaarBackName, setAadhaarBackName] = useState('');
  const [aadhaarBackData, setAadhaarBackData] = useState<string | undefined>(undefined);

  // Step 3: Cricket & Jersey
  const [playerRole, setPlayerRole] = useState<PlayerRole | ''>('');
  const [experience, setExperience] = useState('');
  const [battingStyle, setBattingStyle] = useState('Right-Hand Bat');
  const [bowlingStyle, setBowlingStyle] = useState('Right-Arm Fast');
  const [previousTeam, setPreviousTeam] = useState('');
  const [specialSkills, setSpecialSkills] = useState('');
  const [jerseyName, setJerseyName] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState('');
  const [jerseySize, setJerseySize] = useState('');

  // Step 4: Payment
  const [paymentMode, setPaymentMode] = useState('PhonePe');
  const [utrNumber, setUtrNumber] = useState('');
  const [paymentScreenshotName, setPaymentScreenshotName] = useState('');
  const [paymentScreenshotData, setPaymentScreenshotData] = useState<string | undefined>(undefined);

  const takenJerseyNumbers = useMemo(() => {
    const set = new Set<string>();
    existingPlayers.forEach((p) => {
      if (p.approvalStatus !== 'REJECTED') {
        const clean = String(p.jerseyNum ?? '').trim();
        if (clean) set.add(clean);
      }
    });
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [existingPlayers]);

  const jerseyCheck = useMemo(() => {
    const trimmed = jerseyNumber.trim();
    if (!trimmed) {
      return {
        tone: 'muted' as const,
        valid: false,
        duplicate: false,
        normalized: '',
        text: restrictDuplicateJerseyNumbers
          ? `Enter 0–999 (1–3 digits). Taken: ${takenJerseyNumbers.slice(0, 6).map((n) => `#${n}`).join(', ')}`
          : 'Enter any jersey number from 0 to 999 (1, 2, or 3 digits). Duplicate numbers allowed.',
      };
    }
    const validation = validateJerseyNumber(trimmed);
    if (!validation.valid) {
      return {
        tone: 'error' as const,
        valid: false,
        duplicate: false,
        normalized: '',
        text: validation.error || 'Enter a valid jersey number between 0 and 999.',
      };
    }
    const isDuplicate = takenJerseyNumbers.some((n) =>
      jerseyNumbersMatch(n, validation.normalized),
    );
    if (isDuplicate && restrictDuplicateJerseyNumbers) {
      return {
        tone: 'error' as const,
        valid: false,
        duplicate: true,
        normalized: validation.normalized,
        text: `Jersey #${validation.normalized} is already assigned. Duplicate numbers are currently restricted by Admin.`,
      };
    }
    if (isDuplicate) {
      return {
        tone: 'success' as const,
        valid: true,
        duplicate: true,
        normalized: validation.normalized,
        text: `Jersey #${validation.normalized} accepted (already worn in squad; duplicates currently allowed).`,
      };
    }
    return {
      tone: 'success' as const,
      valid: true,
      duplicate: false,
      normalized: validation.normalized,
      text: `Jersey #${validation.normalized} is available!`,
    };
  }, [jerseyNumber, takenJerseyNumbers, restrictDuplicateJerseyNumbers]);

  const handleStepChange = (nextStep: number) => {
    setFormError('');
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePhotoUpload = (
    e: ChangeEvent<HTMLInputElement>,
    onLoad: (dataUrl: string) => void,
    onCustomFlag?: (val: boolean) => void,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoad(reader.result);
        onCustomFlag?.(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDocUpload = (
    e: ChangeEvent<HTMLInputElement>,
    setName: (name: string) => void,
    setData: (data: string | undefined) => void,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setName(file.name);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setData(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setData(undefined);
    }
  };

  const handleCopyPaymentDetails = async () => {
    const details = `Moti Mata Cricket Club | Pay ₹${TOURNAMENT_FEE} | PhonePe Name: ${PAYMENT_RECIPIENT}`;
    await copyToClipboard(details);
    setQrFeedback(`Copied: ${PAYMENT_RECIPIENT} • ₹${TOURNAMENT_FEE} (${paymentMode})`);
  };

  const handleDownloadQr = () => {
    const link = document.createElement('a');
    link.href = CLUB_IMAGES.phonePeQr;
    link.download = 'MMCC_PhonePe_QR_401.jpg';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setQrFeedback('Official PhonePe QR Code ready to save on your device.');
  };

  const validateBeforeNext = (currentStep: number) => {
    if (currentStep === 1) {
      if (!fullName.trim()) {
        setFormError('Please enter the player full name before proceeding.');
        return false;
      }
      if (mobile.trim() && !/^\d{10}$/.test(mobile.trim())) {
        setFormError('Please enter a valid 10-digit Mobile Number.');
        return false;
      }
      if (whatsapp.trim() && !/^\d{10}$/.test(whatsapp.trim())) {
        setFormError('Please enter a valid 10-digit WhatsApp Number.');
        return false;
      }
      if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setFormError('Please enter a valid email address.');
        return false;
      }
    }
    if (currentStep === 3) {
      if (!playerRole) {
        setFormError('Please select a Player Role before continuing to payment.');
        return false;
      }
      if (!jerseyName.trim()) {
        setFormError('Please enter your desired Jersey Name.');
        return false;
      }
      const jVal = validateJerseyNumber(jerseyNumber);
      if (!jVal.valid) {
        setFormError(jVal.error || 'Please enter a valid Jersey Number between 0 and 999.');
        return false;
      }
      if (
        restrictDuplicateJerseyNumbers &&
        takenJerseyNumbers.some((n) => jerseyNumbersMatch(n, jVal.normalized))
      ) {
        setFormError(
          `Jersey #${jVal.normalized} is already assigned. Please choose another number (0–999).`,
        );
        return false;
      }
      if (!jerseySize) {
        setFormError('Please select a Jersey Size.');
        return false;
      }
    }
    return true;
  };

  const handleSubmitFinal = () => {
    const jVal = validateJerseyNumber(jerseyNumber);
    if (!jVal.valid) {
      setFormError(jVal.error || 'Please return to Step 3 and enter a valid Jersey Number (0–999).');
      return;
    }
    if (
      restrictDuplicateJerseyNumbers &&
      takenJerseyNumbers.some((n) => jerseyNumbersMatch(n, jVal.normalized))
    ) {
      setFormError(
        `Jersey #${jVal.normalized} is already assigned. Please return to Step 3 and choose another number.`,
      );
      return;
    }

    const trimmedUtr = utrNumber.trim();
    if (!trimmedUtr) {
      setFormError('Please enter your PhonePe UTR / Transaction ID before submitting.');
      return;
    }
    if (trimmedUtr.length < 6) {
      setFormError('Please enter a valid UTR / Transaction Reference Number (at least 6 characters).');
      return;
    }

    setFormError('');
    const suffix = Math.floor(110 + Math.random() * 880);
    const chosenJersey = jVal.normalized;
    const regId = `MMCC-2026-${suffix}`;
    const playerId = `MMCC-PL-${suffix}`;

    const newPlayer: PlayerRecord = {
      id: playerId,
      regId,
      name: fullName.trim() || 'New Player',
      fatherName: fatherName.trim() || 'Not Provided',
      dob: formatDisplayDate(dob) || '01/01/2002',
      gender: gender || 'Male',
      mobile: mobile.trim() || '9800000000',
      whatsapp: whatsapp.trim() || mobile.trim() || '9800000000',
      email: email.trim() || 'player@motimatacricketclub.in',
      village: village.trim() || 'Morgaon',
      taluka: taluka.trim() || 'Baramati',
      district: district.trim() || 'Pune',
      state: stateName.trim() || 'Maharashtra',
      fullAddress: fullAddress.trim() || 'Morgaon, Pune',
      emergencyContact: emergencyContact.trim() || mobile.trim() || '9800000000',
      role: (playerRole || 'All-Rounder') as PlayerRole,
      experience: experience || '1-2 Years',
      battingStyle,
      bowlingStyle,
      previousTeam: previousTeam.trim() || 'Village XI',
      specialSkills: specialSkills.trim() || 'All-Round Play',
      jerseyName: (jerseyName.trim() || fullName.trim().split(' ')[0] || 'PLAYER').toUpperCase(),
      jerseyNum: chosenJersey,
      jerseySize: jerseySize || 'L',
      photo: passportPreview,
      fullPhoto: hasCustomFullPhoto ? fullPhotoPreview : undefined,
      aadhaarFrontName: aadhaarFrontName || 'aadhaar_front.jpg',
      aadhaarBackName: aadhaarBackName || 'aadhaar_back.jpg',
      aadhaarFrontData,
      aadhaarBackData,
      aadhaarStatus: aadhaarFrontName && aadhaarBackName ? 'Front & Back Uploaded' : 'Pending Upload',
      paymentMode,
      utrNumber: trimmedUtr,
      paymentScreenshotName: paymentScreenshotName || undefined,
      paymentScreenshotData,
      amount: TOURNAMENT_FEE,
      paymentStatus: 'PENDING VERIFICATION',
      approvalStatus: 'PENDING',
      submittedAt: formatNowTimestamp(),
    };

    onSubmitRegistration(newPlayer);
    setSubmittedReceipt({ regId, utr: trimmedUtr, name: newPlayer.name, jerseyNum: chosenJersey });
  };

  const currentStepMeta = STEP_META[step - 1] ?? STEP_META[0];

  return (
    <div className="flex-1 flex flex-col">
      {/* 4-Step Progress Bar */}
      <section className="bg-light-surface-container-lowest border-b border-light-outline-variant shadow-sm">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-4">
          <div className="flex flex-wrap items-center justify-center gap-3 md:gap-5">
            {STEP_META.map((item, idx) => {
              const isActive = step === item.num;
              const isDone = step > item.num;
              return (
                <div key={item.num} className="flex items-center gap-3 md:gap-5">
                  <button
                    type="button"
                    onClick={() => handleStepChange(item.num)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full font-label text-label-lg whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-royal-blue text-on-royal-blue'
                        : isDone
                          ? 'bg-success-green text-on-success-green'
                          : 'bg-light-surface-container text-navy-blue hover:bg-light-surface-container-high'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-label-sm font-bold ${
                        isActive
                          ? 'bg-golden-yellow text-on-golden-yellow'
                          : isDone
                            ? 'bg-on-success-green text-success-green'
                            : 'bg-navy-blue text-on-navy-blue'
                      }`}
                    >
                      {item.num}
                    </span>
                    <span>{item.label}</span>
                  </button>
                  {idx < STEP_META.length - 1 && (
                    <ChevronRight
                      className="w-4 h-4 text-light-on-surface-variant hidden sm:inline shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main 3-Column Registration Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Club Features */}
        <aside className="lg:col-span-3 bg-navy-blue text-on-navy-blue rounded-md p-5 shadow-sm flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-golden-yellow border-b border-light-primary-container pb-2">
            Club Features
          </h2>
          <nav className="flex flex-col gap-2" aria-label="Club Quick Links">
            <button
              type="button"
              onClick={() => onNavigate('home', { sectionId: 'tournament' })}
              className="flex items-center gap-3 px-3 py-2 rounded hover:bg-light-primary-container transition-colors duration-state-change text-left cursor-pointer"
            >
              <Trophy className="w-5 h-5 text-golden-yellow shrink-0" aria-hidden="true" />
              <span className="font-label text-label-lg">Tournament Updates</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home', { sectionId: 'schedule' })}
              className="flex items-center gap-3 px-3 py-2 rounded hover:bg-light-primary-container transition-colors duration-state-change text-left cursor-pointer"
            >
              <Calendar className="w-5 h-5 text-golden-yellow shrink-0" aria-hidden="true" />
              <span className="font-label text-label-lg">Upcoming Matches</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('gallery')}
              className="flex items-center gap-3 px-3 py-2 rounded hover:bg-light-primary-container transition-colors duration-state-change text-left cursor-pointer"
            >
              <Users className="w-5 h-5 text-golden-yellow shrink-0" aria-hidden="true" />
              <span className="font-label text-label-lg">Player Gallery</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home', { sectionId: 'schedule' })}
              className="flex items-center gap-3 px-3 py-2 rounded hover:bg-light-primary-container transition-colors duration-state-change text-left cursor-pointer"
            >
              <BarChart3 className="w-5 h-5 text-golden-yellow shrink-0" aria-hidden="true" />
              <span className="font-label text-label-lg">Results &amp; Points</span>
            </button>
            <a
              href={CLUB_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 px-3 py-2 rounded hover:bg-light-primary-container transition-colors duration-state-change"
            >
              <Phone className="w-5 h-5 text-golden-yellow shrink-0" aria-hidden="true" />
              <span className="font-label text-label-lg">Contact Us</span>
            </a>
          </nav>
          <div className="mt-2 pt-4 border-t border-light-primary-container">
            <p className="font-headline text-headline-md text-golden-yellow italic">Cricket Beyond Limits...</p>
            <p className="font-body text-label-sm text-light-on-primary-container mt-1">
              Admin WhatsApp Alerts: {CLUB_CONTACT_PHONE}
            </p>
          </div>
        </aside>

        {/* Center: 4-Step Interactive Registration Form */}
        <section className="lg:col-span-6 bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-sm overflow-hidden">
          <header className="bg-navy-blue text-on-navy-blue px-6 py-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserPlus className="w-6 h-6 text-golden-yellow shrink-0" aria-hidden="true" />
              <h1 className="font-title text-title-lg truncate">{currentStepMeta.title}</h1>
            </div>
            <span className="font-mono text-mono-md text-golden-yellow tabular-nums shrink-0">
              {step} / 4
            </span>
          </header>

          <form
            className="p-6 flex flex-col gap-6"
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmitFinal();
            }}
            noValidate
          >
            {formError && (
              <div
                role="alert"
                className="p-3.5 rounded bg-light-error-container text-light-on-error-container border border-crimson-red font-body text-body-md flex items-center gap-2"
              >
                <AlertCircle className="w-5 h-5 text-crimson-red shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            {/* STEP 1: PERSONAL DETAILS */}
            {step === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> Full Name
                  </span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter Player Full Name"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> Father&apos;s Name
                  </span>
                  <input
                    type="text"
                    required
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="Enter Father's Name"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> Date of Birth
                  </span>
                  <input
                    type="date"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> Gender
                  </span>
                  <select
                    required
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md bg-light-surface-container-lowest focus:border-royal-blue focus:outline-none"
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> Mobile Number
                  </span>
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit Mobile Number"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md font-mono tabular-nums focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> WhatsApp Number
                  </span>
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    maxLength={10}
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit WhatsApp Number"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md font-mono tabular-nums focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1 md:col-span-2">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> Email Address
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="player@example.com"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> Village / City
                  </span>
                  <input
                    type="text"
                    required
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder="Enter Village or City"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> Taluka
                  </span>
                  <input
                    type="text"
                    required
                    value={taluka}
                    onChange={(e) => setTaluka(e.target.value)}
                    placeholder="Enter Taluka"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> District
                  </span>
                  <input
                    type="text"
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="Enter District"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> State
                  </span>
                  <input
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Enter State"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1 md:col-span-2">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> Full Residential Address
                  </span>
                  <textarea
                    rows={2}
                    required
                    value={fullAddress}
                    onChange={(e) => setFullAddress(e.target.value)}
                    placeholder="House No, Street, Landmark, Pin Code"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1 md:col-span-2">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> Emergency Contact Number
                  </span>
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    maxLength={10}
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="Parent / Guardian Mobile Number"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md font-mono tabular-nums focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <div className="md:col-span-2 flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (validateBeforeNext(1)) handleStepChange(2);
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-lg hover:bg-navy-blue transition-colors duration-state-change cursor-pointer"
                  >
                    <span>Next Step: Photo &amp; Identity</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: PLAYER PHOTO AND IDENTITY */}
            {step === 2 && (
              <div className="flex flex-col gap-6">
                {/* Passport Size Photo */}
                <div className="p-4 rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-lg text-navy-blue">
                      <span className="text-crimson-red">*</span> Passport Size Photograph
                    </span>
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      JPG, JPEG, PNG supported • Shown on Digital ID Card
                    </span>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-sm hover:bg-navy-blue transition-colors">
                        <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Upload / Change Photo</span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png"
                          className="hidden"
                          onChange={(e) => handlePhotoUpload(e, setPassportPreview, setHasCustomPassport)}
                        />
                      </label>
                      {hasCustomPassport && (
                        <button
                          type="button"
                          onClick={() => {
                            setPassportPreview(CLUB_IMAGES.playerRohit);
                            setHasCustomPassport(false);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-crimson-red text-on-crimson-red font-label text-label-sm cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <ClubImage
                    src={passportPreview}
                    alt="Passport Photo Preview"
                    fallbackLabel="Photo"
                    className="w-24 h-28 rounded object-cover border-2 border-navy-blue bg-light-surface-container-lowest shrink-0"
                  />
                </div>

                {/* Full-size Player Photograph */}
                <div className="p-4 rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-lg text-navy-blue">
                      Additional Full-Size Player Photo
                    </span>
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      Action or standing photo • Preview before submission
                    </span>
                    <label className="cursor-pointer inline-flex items-center gap-1.5 self-start px-4 py-2 rounded-full bg-navy-blue text-on-navy-blue font-label text-label-sm mt-2 hover:bg-royal-blue transition-colors">
                      <ImagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Choose Full-Size Photo</span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png"
                        className="hidden"
                        onChange={(e) => handlePhotoUpload(e, setFullPhotoPreview, setHasCustomFullPhoto)}
                      />
                    </label>
                  </div>
                  <ClubImage
                    src={fullPhotoPreview}
                    alt="Full Size Photo Preview"
                    fallbackLabel="Action"
                    className="w-24 h-28 rounded object-cover border border-light-outline-variant bg-light-surface-container-lowest shrink-0"
                  />
                </div>

                {/* Aadhaar Upload */}
                <div className="p-4 rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="font-label text-label-lg text-navy-blue">
                      <span className="text-crimson-red">*</span> Aadhaar Card Upload (Front &amp; Back)
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-navy-blue text-golden-yellow font-label text-label-sm">
                      <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Restricted Admin Access Only</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1.5 p-3 rounded border border-dashed border-royal-blue bg-light-surface-container-low cursor-pointer">
                      <span className="font-label text-label-sm text-navy-blue">
                        <span className="text-crimson-red">*</span> Aadhaar Front Side (JPG, PNG, PDF)
                      </span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        className="text-label-sm"
                        onChange={(e) => handleDocUpload(e, setAadhaarFrontName, setAadhaarFrontData)}
                      />
                      {aadhaarFrontName && (
                        <span className="font-mono text-[11px] text-success-green truncate">
                          Selected: {aadhaarFrontName}
                        </span>
                      )}
                    </label>
                    <label className="flex flex-col gap-1.5 p-3 rounded border border-dashed border-royal-blue bg-light-surface-container-low cursor-pointer">
                      <span className="font-label text-label-sm text-navy-blue">
                        <span className="text-crimson-red">*</span> Aadhaar Back Side (JPG, PNG, PDF)
                      </span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        className="text-label-sm"
                        onChange={(e) => handleDocUpload(e, setAadhaarBackName, setAadhaarBackData)}
                      />
                      {aadhaarBackName && (
                        <span className="font-mono text-[11px] text-success-green truncate">
                          Selected: {aadhaarBackName}
                        </span>
                      )}
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => handleStepChange(1)}
                    className="px-5 py-2.5 rounded-full border border-light-outline-variant text-navy-blue font-label text-label-lg hover:bg-light-surface-container-low cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepChange(3)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-lg hover:bg-navy-blue transition-colors cursor-pointer"
                  >
                    <span>Next Step: Cricket &amp; Jersey</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: CRICKET AND JERSEY DETAILS */}
            {step === 3 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> Player Role
                  </span>
                  <select
                    required
                    value={playerRole}
                    onChange={(e) => setPlayerRole(e.target.value as PlayerRole | '')}
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md bg-light-surface-container-lowest focus:border-royal-blue focus:outline-none"
                  >
                    <option value="">Select Role</option>
                    <option value="Batsman">Batsman</option>
                    <option value="Bowler">Bowler</option>
                    <option value="Wicket Keeper">Wicket Keeper</option>
                    <option value="All-Rounder">All-Rounder</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">
                    <span className="text-crimson-red">*</span> Playing Experience
                  </span>
                  <select
                    required
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md bg-light-surface-container-lowest focus:border-royal-blue focus:outline-none"
                  >
                    <option value="">Select Experience</option>
                    <option value="1-2 Years">1–2 Years</option>
                    <option value="3-5 Years">3–5 Years</option>
                    <option value="5+ Years">5+ Years</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">Batting Style</span>
                  <select
                    value={battingStyle}
                    onChange={(e) => setBattingStyle(e.target.value)}
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md bg-light-surface-container-lowest focus:border-royal-blue focus:outline-none"
                  >
                    <option value="Right-Hand Bat">Right-Hand Bat</option>
                    <option value="Left-Hand Bat">Left-Hand Bat</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">Bowling Style</span>
                  <select
                    value={bowlingStyle}
                    onChange={(e) => setBowlingStyle(e.target.value)}
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md bg-light-surface-container-lowest focus:border-royal-blue focus:outline-none"
                  >
                    <option value="Right-Arm Fast">Right-Arm Fast</option>
                    <option value="Right-Arm Spin">Right-Arm Spin</option>
                    <option value="Left-Arm Fast">Left-Arm Fast</option>
                    <option value="Left-Arm Spin">Left-Arm Spin</option>
                    <option value="None">None</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">Previous Team</span>
                  <input
                    type="text"
                    value={previousTeam}
                    onChange={(e) => setPreviousTeam(e.target.value)}
                    placeholder="e.g. Village XI"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg text-navy-blue">Special Skills (Optional)</span>
                  <input
                    type="text"
                    value={specialSkills}
                    onChange={(e) => setSpecialSkills(e.target.value)}
                    placeholder="e.g. Death Bowling, Slip Catching"
                    className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                  />
                </label>

                {/* Jersey Details Highlight Box */}
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-md bg-golden-yellow/20 border-2 border-crimson-red">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-lg text-navy-blue">
                      <span className="text-crimson-red">*</span> Jersey Name
                    </span>
                    <input
                      type="text"
                      required
                      value={jerseyName}
                      onChange={(e) => setJerseyName(e.target.value.toUpperCase())}
                      placeholder="e.g. ROHIT, VILAS"
                      className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-md uppercase focus:border-royal-blue focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-lg text-navy-blue">
                      <span className="text-crimson-red">*</span> Jersey No. (0–999)
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{1,3}"
                      maxLength={3}
                      required
                      value={jerseyNumber}
                      onChange={(e) => setJerseyNumber(sanitizeJerseyInput(e.target.value))}
                      placeholder="e.g. 7, 18, 45, 123, 999"
                      className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-md font-mono tabular-nums focus:border-royal-blue focus:outline-none"
                    />
                    <span
                      className={`font-label text-label-sm ${
                        jerseyCheck.tone === 'error'
                          ? 'text-crimson-red'
                          : jerseyCheck.tone === 'success'
                            ? 'text-success-green'
                            : 'text-light-on-surface-variant'
                      }`}
                    >
                      {jerseyCheck.text}
                    </span>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-lg text-navy-blue">
                      <span className="text-crimson-red">*</span> Jersey Size
                    </span>
                    <select
                      required
                      value={jerseySize}
                      onChange={(e) => setJerseySize(e.target.value)}
                      className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                    >
                      <option value="">Select Size</option>
                      <option value="S">S</option>
                      <option value="M">M</option>
                      <option value="L">L</option>
                      <option value="XL">XL</option>
                      <option value="XXL">XXL</option>
                      <option value="XXXL">XXXL</option>
                    </select>
                  </label>
                </div>

                <div className="md:col-span-2 flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => handleStepChange(2)}
                    className="px-5 py-2.5 rounded-full border border-light-outline-variant text-navy-blue font-label text-label-lg hover:bg-light-surface-container-low cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (validateBeforeNext(3)) handleStepChange(4);
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-lg hover:bg-navy-blue transition-colors cursor-pointer"
                  >
                    <span>Next Step: Payment (₹{TOURNAMENT_FEE})</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: PAYMENT (EXACT UPLOADED PHONEPE QR CODE) */}
            {step === 4 && (
              <div className="flex flex-col gap-5">
                {/* Payment Method Selector */}
                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-lg text-navy-blue">Select Payment Mode</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PAYMENT_MODES.map((mode) => {
                      const active = paymentMode === mode.value;
                      return (
                        <label
                          key={mode.value}
                          className={`flex items-center gap-2 p-2.5 rounded border cursor-pointer transition-colors ${
                            active
                              ? 'border-royal-blue bg-light-secondary-container/40'
                              : 'border-light-outline-variant hover:bg-light-surface-container-low'
                          }`}
                        >
                          <input
                            type="radio"
                            name="payMode"
                            value={mode.value}
                            checked={active}
                            onChange={() => setPaymentMode(mode.value)}
                            className="text-royal-blue accent-royal-blue"
                          />
                          <span className="font-label text-label-sm text-navy-blue">{mode.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Official Club PhonePe QR Card */}
                <div className="rounded-md border-2 border-navy-blue bg-light-surface-container-low p-6 flex flex-col items-center text-center gap-3">
                  <h3 className="font-headline text-headline-md text-navy-blue uppercase tracking-wide">
                    SCAN &amp; PAY USING PHONEPE
                  </h3>
                  <p className="font-title text-title-md text-crimson-red font-bold">
                    Pay ₹{TOURNAMENT_FEE} Registration Fee
                  </p>

                  {/* Exact Uploaded QR Image */}
                  <div className="bg-light-surface-container-lowest p-3 rounded-md border border-light-outline-variant shadow-sm">
                    <ClubImage
                      src={CLUB_IMAGES.phonePeQr}
                      alt={`Official PhonePe QR Code for ${PAYMENT_RECIPIENT}`}
                      fallbackLabel="PhonePe QR"
                      className="w-56 sm:w-64 h-auto rounded object-contain mx-auto"
                    />
                  </div>

                  <div className="flex flex-col gap-0.5">
                    <span className="font-title text-title-md text-navy-blue">{PAYMENT_RECIPIENT}</span>
                    <span className="font-mono text-mono-md text-light-on-surface-variant">
                      Amount: ₹{TOURNAMENT_FEE} • App: {paymentMode}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleDownloadQr}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-navy-blue bg-light-surface-container-lowest text-navy-blue font-label text-label-sm hover:bg-light-surface-container cursor-pointer"
                    >
                      <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Download QR</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyPaymentDetails}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-navy-blue text-on-navy-blue font-label text-label-sm hover:bg-royal-blue transition-colors cursor-pointer"
                    >
                      <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Copy Payment Details</span>
                    </button>
                  </div>
                  {qrFeedback && (
                    <p className="font-label text-label-sm text-success-green">{qrFeedback}</p>
                  )}
                </div>

                {/* I HAVE COMPLETED PAYMENT Trigger */}
                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => setShowUtrSection(true)}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-success-green text-on-success-green font-label text-label-lg shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>I HAVE COMPLETED PAYMENT</span>
                  </button>

                  {/* UTR & Screenshot Verification Form */}
                  {showUtrSection && !submittedReceipt && (
                    <div className="p-4 rounded-md border border-royal-blue bg-light-surface-container-lowest flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-title text-title-md text-navy-blue">
                          Submit Payment Verification
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-warning-amber text-on-warning-amber font-label text-label-sm">
                          PENDING VERIFICATION
                        </span>
                      </div>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-lg text-navy-blue">
                          <span className="text-crimson-red">*</span> UTR / Transaction ID
                        </span>
                        <input
                          type="text"
                          value={utrNumber}
                          onChange={(e) => setUtrNumber(e.target.value)}
                          placeholder="Enter 12-digit PhonePe / UPI UTR Number"
                          className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-md focus:border-royal-blue focus:outline-none"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-lg text-navy-blue">
                          Upload Payment Screenshot
                        </span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png"
                          className="text-label-sm"
                          onChange={(e) =>
                            handleDocUpload(e, setPaymentScreenshotName, setPaymentScreenshotData)
                          }
                        />
                        {paymentScreenshotName && (
                          <span className="font-mono text-[11px] text-success-green truncate">
                            Selected: {paymentScreenshotName}
                          </span>
                        )}
                      </label>
                      <button
                        type="submit"
                        className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-lg hover:bg-navy-blue transition-colors cursor-pointer"
                      >
                        <span>Submit UTR &amp; Generate Registration ID</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Registration Submitted Receipt Card */}
                {submittedReceipt && (
                  <div className="p-5 rounded-md border-2 border-success-green bg-light-surface-container-low flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-title text-title-lg text-navy-blue">
                        Registration Submitted!
                      </span>
                      <span className="px-3 py-1 rounded-full bg-warning-amber text-on-warning-amber font-label text-label-sm">
                        PENDING VERIFICATION
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Your payment will be confirmed once verified by our authorised admin. WhatsApp &amp; SMS confirmation will be sent automatically upon approval.
                    </p>
                    <div className="grid grid-cols-2 gap-2 p-3 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md">
                      <span className="text-light-on-surface-variant">Player:</span>
                      <span className="font-bold text-navy-blue">{submittedReceipt.name}</span>
                      <span className="text-light-on-surface-variant">Jersey Number:</span>
                      <span className="font-bold text-royal-blue tabular-nums">
                        #{submittedReceipt.jerseyNum}
                      </span>
                      <span className="text-light-on-surface-variant">Registration ID:</span>
                      <span className="font-bold text-navy-blue tabular-nums">
                        {submittedReceipt.regId}
                      </span>
                      <span className="text-light-on-surface-variant">UTR Number:</span>
                      <span className="font-bold text-royal-blue tabular-nums">
                        {submittedReceipt.utr}
                      </span>
                      <span className="text-light-on-surface-variant">Amount:</span>
                      <span className="font-bold text-crimson-red tabular-nums">
                        ₹{TOURNAMENT_FEE}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => onNavigate('admin')}
                        className="px-4 py-2 rounded-full bg-navy-blue text-on-navy-blue font-label text-label-sm hover:bg-royal-blue transition-colors cursor-pointer"
                      >
                        Verify in Admin Dashboard
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('gallery')}
                        className="px-4 py-2 rounded-full border border-navy-blue text-navy-blue font-label text-label-sm hover:bg-light-surface-container cursor-pointer"
                      >
                        View Player Gallery
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => handleStepChange(3)}
                    className="px-5 py-2.5 rounded-full border border-light-outline-variant text-navy-blue font-label text-label-lg hover:bg-light-surface-container-low cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              </div>
            )}
          </form>
        </section>

        {/* Right Sidebar: Fee Summary & Quick QR Preview */}
        <aside className="lg:col-span-3 flex flex-col gap-6">
          <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-5 shadow-sm text-center flex flex-col items-center gap-2">
            <span className="font-title text-title-md text-navy-blue">₹ Registration Fee</span>
            <span className="font-display text-display-lg text-crimson-red tabular-nums">
              ₹{TOURNAMENT_FEE}
            </span>
            <span className="px-4 py-1 rounded bg-golden-yellow text-on-golden-yellow font-label text-label-lg font-bold">
              Per Player Only
            </span>
          </div>

          <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-sm overflow-hidden">
            <header className="bg-navy-blue text-on-navy-blue px-4 py-3 flex items-center gap-2">
              <ScanLine className="w-5 h-5 text-golden-yellow shrink-0" aria-hidden="true" />
              <h3 className="font-title text-title-md">Payment Details</h3>
            </header>
            <div className="p-4 flex flex-col items-center gap-3 text-center">
              <ClubImage
                src={CLUB_IMAGES.phonePeQr}
                alt="PhonePe QR Preview"
                fallbackLabel="QR"
                className="w-32 h-auto rounded border border-light-outline-variant"
              />
              <div className="font-body text-body-md">
                <p className="font-bold text-navy-blue">{PAYMENT_RECIPIENT}</p>
                <p className="text-light-on-surface-variant">
                  PhonePe • ₹{TOURNAMENT_FEE}
                </p>
              </div>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
