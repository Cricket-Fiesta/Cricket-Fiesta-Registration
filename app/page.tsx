'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Users,
  Upload,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Trophy,
  Loader2,
  Clock3,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ListOrdered,
  Lock,
  Info,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { uploadAsset } from '@/lib/storage';
import TeamLogo from '@/components/TeamLogo';
import PlayerAvatar from '@/components/PlayerAvatar';

const PRESET_COLORS = [
  { name: 'Royal Blue', hex: '#1d4ed8' },
  { name: 'Deep Navy', hex: '#0f172a' },
  { name: 'Sky Cyan', hex: '#0284c7' },
  { name: 'Emerald Green', hex: '#059669' },
  { name: 'Crimson Red', hex: '#dc2626' },
  { name: 'Amber Gold', hex: '#d97706' },
  { name: 'Electric Violet', hex: '#7c3aed' },
  { name: 'Teal', hex: '#0d9488' },
];

const ACADEMIC_YEARS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Staff / Alumni',
];

const PLAYER_AVATARS = [1, 2, 3, 4, 5, 6];

interface SimplePlayer {
  id: string;
  name: string;
  role: 'Batsman' | 'Bowler' | 'All-Rounder' | 'Wicket-Keeper';
  avatarId: number;
}

interface TeamFixture {
  id: string;
  match_number: number | null;
  team_a_id: string | null;
  team_b_id: string | null;
  match_date: string;
  venue: string | null;
}

type TeamMatchStatus = 'idle' | 'loading' | 'ready' | 'none' | 'error';

function MatchCountdownPanel({
  match,
  status,
  isTeamMatch,
  isMatchDay,
  now,
}: {
  match: TeamFixture | null;
  status: TeamMatchStatus;
  isTeamMatch: boolean;
  isMatchDay: boolean;
  now: number;
}) {
  if (status === 'idle') return null;

  const matchTimestamp = match ? Date.parse(match.match_date) : NaN;
  const remainingMs = Number.isFinite(matchTimestamp)
    ? Math.max(matchTimestamp - now, 0)
    : 0;
  const countdownUnits = [
    { label: 'Days', value: Math.floor(remainingMs / 86_400_000) },
    { label: 'Hours', value: Math.floor((remainingMs / 3_600_000) % 24) },
    { label: 'Minutes', value: Math.floor((remainingMs / 60_000) % 60) },
    { label: 'Seconds', value: Math.floor((remainingMs / 1_000) % 60) },
  ];

  return (
    <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-blue-950 to-blue-800 p-5 text-white shadow-lg sm:p-6">
      <div className="flex items-center justify-center gap-2 text-cyan-200">
        <Clock3 className="h-5 w-5" />
        <span className="text-xs font-black uppercase tracking-[0.24em] sm:text-sm">
          Ready to Battle
        </span>
      </div>

      {status === 'loading' && (
        <div className="mt-4 flex items-center justify-center gap-2 text-sm text-blue-100">
          <Loader2 className="h-4 w-4 animate-spin" />
          Checking the next match schedule...
        </div>
      )}

      {status === 'ready' && match && (
        <>
          <p className="mt-3 text-center text-sm font-semibold text-blue-100">
            {remainingMs > 0
              ? isMatchDay
                ? 'Match Day starts in'
                : isTeamMatch
                ? "Your team's next match starts in"
                : 'The next scheduled match starts in'
              : 'Match time is here!'}
          </p>
          {remainingMs > 0 ? (
            <div className="mt-4 grid grid-cols-4 gap-2 sm:gap-3">
              {countdownUnits.map(({ label, value }) => (
                <div
                  key={label}
                  className="rounded-xl border border-white/15 bg-white/10 px-1 py-3 text-center backdrop-blur-sm sm:px-2"
                >
                  <div className="text-2xl font-black tabular-nums text-white sm:text-3xl">
                    {String(value).padStart(2, '0')}
                  </div>
                  <div className="mt-1 text-[9px] font-bold uppercase tracking-wider text-cyan-100 sm:text-[10px]">
                    {label}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-center text-sm font-bold text-cyan-100">
              The scheduled start time has arrived.
            </p>
          )}
          <p className="mt-4 text-center text-xs font-medium text-blue-100">
            {match.match_number ? `Match ${match.match_number} · ` : ''}
            {new Date(match.match_date).toLocaleString(undefined, {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              hour: 'numeric',
              minute: '2-digit',
            })}
            {match.venue ? ` · ${match.venue}` : ''}
          </p>
          {!isMatchDay && !isTeamMatch && (
            <p className="mt-2 text-center text-[11px] leading-relaxed text-cyan-100">
              Your team's fixture may not be assigned yet. This timer shows the next scheduled tournament match.
            </p>
          )}
        </>
      )}

      {status === 'none' && (
        <p className="mx-auto mt-3 max-w-md text-center text-sm leading-relaxed text-blue-100">
          The countdown will appear here as soon as Admin saves an upcoming match date and time.
        </p>
      )}

      {status === 'error' && (
        <p className="mx-auto mt-3 max-w-md text-center text-sm leading-relaxed text-blue-100">
          We could not load the match schedule. Please refresh the page to try again.
        </p>
      )}
    </div>
  );
}

export default function TeamRegistrationPage() {
  // Registration Settings (controlled by Admin)
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [isOpen, setIsOpen] = useState<boolean>(true);
  const [requiredPlayerCount, setRequiredPlayerCount] = useState<number>(11);
  const [registrationMatchDay, setRegistrationMatchDay] = useState<string | null>(null);
  const [closeMessage, setCloseMessage] = useState<string>(
    'Team registration for Cricket Fiesta 27 is currently closed by the tournament administrators.'
  );

  // Step 1 or Step 2
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);

  // Step 1: Team Details
  const [teamName, setTeamName] = useState('');
  const [shortName, setShortName] = useState('');
  const [isShortNameCustomized, setIsShortNameCustomized] = useState(false);
  const [academicYear, setAcademicYear] = useState('1st Year');
  const [colorCode, setColorCode] = useState('#1d4ed8');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);

  // Auto-generate Short Code from Team Name (takes first 2 letters or initials)
  const generateAutoShortCode = (name: string): string => {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return '';
    if (words.length === 1) {
      // Single word: take first 2 letters (e.g. "Titans" -> "TI")
      return words[0].slice(0, 2).toUpperCase();
    }
    // 2 or more words: take first letter of each word (e.g. "Software Titans" -> "ST")
    return words
      .map((w) => w[0])
      .join('')
      .slice(0, 4)
      .toUpperCase();
  };

  const handleTeamNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTeamName(val);
    if (!isShortNameCustomized) {
      setShortName(generateAutoShortCode(val));
    }
  };

  // Step 2: Squad / Players (Starts with 1 player, more can be added)
  const [players, setPlayers] = useState<SimplePlayer[]>([
    { id: 'p-1', name: '', role: 'Batsman', avatarId: 1 },
  ]);

  // Load Registration Settings from Admin (/api/settings + Supabase fallback)
  useEffect(() => {
    const fetchSettings = async () => {
      let loaded = false;
      try {
        const res = await fetch('/api/settings', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (typeof data.is_open === 'boolean') setIsOpen(data.is_open);
          if (data.required_player_count) setRequiredPlayerCount(data.required_player_count);
          setRegistrationMatchDay(
            typeof data.match_day === 'string' && data.match_day ? data.match_day : null
          );
          if (data.close_message) setCloseMessage(data.close_message);
          loaded = true;
        }
      } catch (err) {
        console.warn('API settings fetch note:', err);
      }

      if (!loaded) {
        try {
          const { data } = await supabase
            .from('registration_settings')
            .select('*')
            .eq('id', 'default')
            .single();

          if (data) {
            if (typeof data.is_open === 'boolean') setIsOpen(data.is_open);
            if (data.required_player_count) setRequiredPlayerCount(data.required_player_count);
            setRegistrationMatchDay(
              typeof data.match_day === 'string' && data.match_day ? data.match_day : null
            );
            if (data.close_message) setCloseMessage(data.close_message);
          }
        } catch (err) {
          console.warn('Supabase settings fetch warning:', err);
        }
      }

      setSettingsLoading(false);
    };

    fetchSettings();

    // Poll every 3 seconds for dynamic real-time Open/Close updates
    const pollInterval = setInterval(fetchSettings, 3000);

    // Subscribe to realtime changes from Supabase (when table is present)
    const channel = supabase
      .channel('registration_settings_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'registration_settings' },
        (payload: any) => {
          if (payload.new) {
            if (typeof payload.new.is_open === 'boolean') setIsOpen(payload.new.is_open);
            if (payload.new.required_player_count) setRequiredPlayerCount(payload.new.required_player_count);
            setRegistrationMatchDay(
              typeof payload.new.match_day === 'string' && payload.new.match_day
                ? payload.new.match_day
                : null
            );
            if (payload.new.close_message) setCloseMessage(payload.new.close_message);
          }
        }
      )
      .subscribe();

    return () => {
      clearInterval(pollInterval);
      supabase.removeChannel(channel);
    };
  }, []);

  // Submission States
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedTeam, setSubmittedTeam] = useState<{
    id: string;
    name: string;
    short_name: string;
    academic_year?: string;
    color_code: string;
    logo_url: string | null;
    playersCount: number;
    squad: SimplePlayer[];
  } | null>(null);
  const [nextTeamMatch, setNextTeamMatch] = useState<TeamFixture | null>(null);
  const [nextMatchIsTeamFixture, setNextMatchIsTeamFixture] = useState(true);
  const [teamMatchStatus, setTeamMatchStatus] = useState<TeamMatchStatus>('idle');
  const [countdownNow, setCountdownNow] = useState(Date.now());
  const submittedTeamId = submittedTeam?.id;

  useEffect(() => {
    let active = true;
    let loadingSchedule = false;
    const loadNextTeamMatch = async (showLoading = false) => {
      if (loadingSchedule) return;
      loadingSchedule = true;
      if (showLoading) setTeamMatchStatus('loading');
      try {
        const { data, error } = await supabase
          .from('matches')
          .select('id, match_number, team_a_id, team_b_id, match_date, venue')
          .eq('status', 'upcoming')
          .gte('match_date', new Date().toISOString())
          .order('match_date', { ascending: true })
          .order('match_number', { ascending: true });

        if (!active) return;
        if (error) {
          console.error('Failed to load the upcoming match schedule:', error);
          setNextTeamMatch(null);
          setTeamMatchStatus('error');
          return;
        }

        const scheduledMatches = data || [];
        const teamMatch = submittedTeamId
          ? scheduledMatches.find(
              (match) =>
                match.team_a_id === submittedTeamId || match.team_b_id === submittedTeamId
            )
          : undefined;
        const matchToCountDown = teamMatch || scheduledMatches[0];

        if (!matchToCountDown) {
          setNextTeamMatch(null);
          setTeamMatchStatus('none');
          return;
        }

        setNextTeamMatch(matchToCountDown as TeamFixture);
        setNextMatchIsTeamFixture(Boolean(teamMatch));
        setTeamMatchStatus('ready');
      } catch (error) {
        if (!active) return;
        console.error('Failed to load the upcoming match schedule:', error);
        setNextTeamMatch(null);
        setTeamMatchStatus('error');
      } finally {
        loadingSchedule = false;
      }
    };

    void loadNextTeamMatch(true);
    const channel = supabase
      .channel(`upcoming-match-countdown-${submittedTeamId || 'unregistered'}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'matches' },
        () => {
          void loadNextTeamMatch();
        }
      )
      .subscribe();
    const schedulePollInterval = window.setInterval(() => {
      void loadNextTeamMatch();
    }, 3000);
    const clockInterval = window.setInterval(() => setCountdownNow(Date.now()), 1000);

    return () => {
      active = false;
      window.clearInterval(schedulePollInterval);
      window.clearInterval(clockInterval);
      void supabase.removeChannel(channel);
    };
  }, [submittedTeamId]);

  const registrationMatchDayForCountdown =
    registrationMatchDay &&
    Number.isFinite(Date.parse(registrationMatchDay)) &&
    Date.parse(registrationMatchDay) > countdownNow
      ? registrationMatchDay
      : null;
  const registrationMatchDayFixture: TeamFixture | null = registrationMatchDayForCountdown
    ? {
        id: 'registration-match-day',
        match_number: null,
        team_a_id: null,
        team_b_id: null,
        match_date: registrationMatchDayForCountdown,
        venue: null,
      }
    : null;
  const countdownMatch = registrationMatchDayFixture || nextTeamMatch;
  const countdownStatus = registrationMatchDayFixture ? 'ready' : teamMatchStatus;
  const countdownIsTeamMatch =
    !registrationMatchDayFixture && nextMatchIsTeamFixture;

  // Handle Team Logo selection with strict 3MB validation
  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLogoError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setLogoError('Please choose a valid image file (PNG, JPG, or WEBP).');
      return;
    }

    const max3MB = 3 * 1024 * 1024; // 3MB limit
    if (file.size > max3MB) {
      const mbSize = (file.size / (1024 * 1024)).toFixed(2);
      setLogoError(`⚠️ Selected logo is ${mbSize}MB. Maximum allowed size is 3MB! Please compress or select a smaller image.`);
      return;
    }

    setLogoFile(file);
    const previewUrl = URL.createObjectURL(file);
    setLogoPreview(previewUrl);
  };

  const removeLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    setLogoError(null);
  };

  // Next button from Step 1 to Step 2
  const handleGoToStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const cleanTeamName = teamName.trim();
    const cleanShortName = shortName.trim().toUpperCase();

    if (!cleanTeamName) {
      setSubmitError('Please enter your official Team Name.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (!cleanShortName || cleanShortName.length < 2 || cleanShortName.length > 5) {
      setSubmitError('Short code must be between 2 and 5 characters (e.g. "RCB", "TS").');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setCurrentStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Add new player slot (Strictly restricted to requiredPlayerCount)
  const handleAddPlayer = () => {
    if (players.length >= requiredPlayerCount) {
      alert(
        `The tournament rules require exactly ${requiredPlayerCount} players per team. You have reached the squad limit.`
      );
      return;
    }
    const newId = `p-${Date.now()}`;
    setPlayers((prev) => [
      ...prev,
      {
        id: newId,
        name: '',
        role: 'Batsman',
        avatarId: (prev.length % PLAYER_AVATARS.length) + 1,
      },
    ]);
  };

  // Remove player slot
  const handleRemovePlayer = (id: string) => {
    if (players.length <= 1) {
      alert('Your team must have at least one player.');
      return;
    }
    setPlayers((prev) => prev.filter((p) => p.id !== id));
  };

  // Update player field
  const updatePlayerField = (id: string, field: 'name' | 'role', value: any) => {
    setPlayers((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const updatePlayerAvatar = (id: string, avatarId: number) => {
    setPlayers((prev) => prev.map((player) => (
      player.id === id ? { ...player, avatarId } : player
    )));
  };

  // Reorder player in batting lineup
  const movePlayer = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= players.length) return;
    setPlayers((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  // Final Submit
  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const cleanTeamName = teamName.trim();
    const cleanShortName = shortName.trim().toUpperCase();

    // Check player names and strict required count (Neither more nor less!)
    const validPlayers = players.filter((p) => p.name.trim().length > 0);

    if (validPlayers.length < requiredPlayerCount) {
      const needed = requiredPlayerCount - validPlayers.length;
      setSubmitError(
        `Squad Rule Violation: Exactly ${requiredPlayerCount} players are required per team. You currently have ${validPlayers.length} named player(s) (${needed} more player${
          needed > 1 ? 's' : ''
        } needed). Please add all ${requiredPlayerCount} players before registering.`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (validPlayers.length > requiredPlayerCount) {
      const extra = validPlayers.length - requiredPlayerCount;
      setSubmitError(
        `Squad Rule Violation: A team cannot exceed ${requiredPlayerCount} players. You currently have ${extra} extra player(s). Please remove them.`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);

    try {
      // 1. Upload Team Logo if provided
      let uploadedLogoUrl: string | null = null;
      if (logoFile) {
        const logoUpload = await uploadAsset(logoFile, 'teams', cleanShortName);
        if (logoUpload.url) {
          uploadedLogoUrl = logoUpload.url;
        } else if (logoUpload.error) {
          console.warn('Team logo could not be saved, proceeding with team creation:', logoUpload.error);
        }
      }

      // 2. Insert Team into Supabase
      const teamPayload: any = {
        name: cleanTeamName,
        short_name: cleanShortName,
        academic_year: academicYear,
        color_code: colorCode,
        logo_url: uploadedLogoUrl,
      };

      let teamRecord: any = null;
      const { data: insertedTeam, error: teamError } = await supabase
        .from('teams')
        .insert([teamPayload])
        .select()
        .single();

      if (teamError) {
        // Fallback: if 'academic_year' column doesn't exist in Supabase yet, retry without it
        if (teamError.message?.toLowerCase().includes('academic_year')) {
          delete teamPayload.academic_year;
          const { data: retryTeam, error: retryError } = await supabase
            .from('teams')
            .insert([teamPayload])
            .select()
            .single();

          if (retryError) throw new Error(`Failed to create team: ${retryError.message}`);
          teamRecord = retryTeam;
        } else {
          throw new Error(`Failed to create team: ${teamError.message}`);
        }
      } else {
        teamRecord = insertedTeam;
      }

      const teamId = teamRecord.id;

      // Sync academic year to local storage cache so it persists even before SQL migration
      try {
        const stored = JSON.parse(localStorage.getItem('cricket_fiesta_team_years') || '{}');
        stored[teamId] = academicYear;
        localStorage.setItem('cricket_fiesta_team_years', JSON.stringify(stored));
      } catch {}

      // 3. Insert players with explicit batting order (jersey_number = 1, 2, 3...)
      const playerRowsToInsert = validPlayers.map((p, idx) => ({
        team_id: teamId,
        name: p.name.trim(),
        role: p.role,
        jersey_number: idx + 1,
        photo_url: `/avatars/player-${p.avatarId}.jpg`,
      }));

      const { error: playersError } = await supabase.from('players').insert(playerRowsToInsert);
      if (playersError) {
        throw new Error(`Team created, but failed to save squad players: ${playersError.message}`);
      }

      // Success State
      setSubmittedTeam({
        id: teamId,
        name: cleanTeamName,
        short_name: cleanShortName,
        academic_year: academicYear,
        color_code: colorCode,
        logo_url: uploadedLogoUrl,
        playersCount: playerRowsToInsert.length,
        squad: validPlayers,
      });

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      console.error(err);
      const msg = err?.message || '';
      if (msg.toLowerCase().includes('failed to fetch')) {
        setSubmitError(
          '⚠️ Connection to Supabase failed ("Failed to fetch"). Your Supabase project is currently PAUSED due to inactivity. Please log in to https://supabase.com/dashboard and click "Restore project" to reactivate it!'
        );
      } else {
        setSubmitError(msg || 'Registration failed. Please check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Reset form to register another team
  const handleReset = () => {
    setCurrentStep(1);
    setTeamName('');
    setShortName('');
    setIsShortNameCustomized(false);
    setAcademicYear('1st Year');
    setColorCode('#1d4ed8');
    setLogoFile(null);
    setLogoPreview(null);
    setLogoError(null);
    setPlayers([
      { id: 'p-1', name: '', role: 'Batsman', avatarId: 1 },
    ]);
    setSubmittedTeam(null);
    setSubmitError(null);
  };

  // -------------------------------------------------------------
  // REGISTRATION CLOSED SCREEN (Triggered by Admin)
  // -------------------------------------------------------------
  if (!settingsLoading && !isOpen) {
    return (
      <div className="max-w-xl mx-auto py-10 px-2 space-y-6 animate-fade-in">
        <div className="bg-white border-2 border-rose-200 rounded-3xl p-8 sm:p-10 text-center shadow-lg space-y-5">
          <div className="w-20 h-20 bg-rose-50 border-2 border-rose-200 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <Lock className="w-9 h-9" />
          </div>

          <div className="space-y-2">
            <span className="text-xs uppercase font-extrabold tracking-wider text-rose-700 bg-rose-100 px-3 py-1 rounded-full border border-rose-200">
              Registration Closed
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-blue-950 mt-1">
              Team Registration is Closed
            </h2>
            <p className="text-slate-600 text-sm max-w-md mx-auto leading-relaxed pt-1">
              {closeMessage ||
                'Team registration for Cricket Fiesta 27 is currently closed by the tournament administrators.'}
            </p>
          </div>

          <MatchCountdownPanel
            match={countdownMatch}
            status={countdownStatus}
            isTeamMatch={countdownIsTeamMatch}
            isMatchDay={Boolean(registrationMatchDayFixture)}
            now={countdownNow}
          />

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/teams"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition"
            >
              <Users className="w-4 h-4" />
              <span>View Confirmed Registered Teams</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // SUCCESS SCREEN
  // -------------------------------------------------------------
  if (submittedTeam) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 py-6">
        <div className="bg-white border-2 border-green-500 rounded-3xl p-6 sm:p-8 shadow-lg text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-green-100 text-green-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-green-700 bg-green-50 px-3 py-1 rounded-full border border-green-200">
              Registration Successfull 🎉
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-blue-950 pt-2">
              {submittedTeam.name}
            </h1>
            <p className="text-slate-600 text-sm">
              Your squad has been officially registered for Cricket Fiesta &apos;27!
            </p>
          </div>

          {/* Team Preview Card */}
          <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-blue-700 text-white rounded-2xl p-5 sm:p-6 flex items-center gap-4 text-left shadow-md">
            <TeamLogo
              name={submittedTeam.name}
              shortName={submittedTeam.short_name}
              logoUrl={submittedTeam.logo_url}
              size={64}
              className="border-white ring-2 ring-blue-300/40"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-lg text-white truncate">{submittedTeam.name}</h3>
                <span className="text-xs font-mono font-bold bg-white text-blue-800 px-2 py-0.5 rounded">
                  {submittedTeam.short_name}
                </span>
                {submittedTeam.academic_year && (
                  <span className="text-xs bg-blue-600/80 text-blue-100 px-2 py-0.5 rounded-full font-medium">
                    {submittedTeam.academic_year}
                  </span>
                )}
              </div>
              <p className="text-xs text-blue-200 mt-1">
                Squad Registered: <strong>{submittedTeam.playersCount} Players</strong>
              </p>
            </div>
          </div>

          {/* Players List Preview */}
          <div className="bg-blue-50/50 rounded-2xl p-4 text-left border border-blue-100 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-950">
              Registered Squad Members ({submittedTeam.squad.length})
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto">
              {submittedTeam.squad.map((p, idx) => (
                <div
                  key={idx}
                  className="bg-white p-2.5 rounded-xl border border-blue-100 flex items-center justify-between text-xs"
                >
                  <span className="font-bold text-blue-950 truncate">{p.name}</span>
                  <span className="text-[11px] text-blue-700 font-semibold bg-blue-50 px-2 py-0.5 rounded">
                    {p.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-3">
            <Link
              href="/teams"
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm shadow-sm transition"
            >
              <ShieldCheck className="w-4 h-4" />
              View Registered Teams
            </Link>
            <button
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 font-bold rounded-xl text-sm shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              Register Another Team
            </button>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 2-STEP REGISTRATION FORM
  // -------------------------------------------------------------
  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* Clean Page Title (Removed University of Kelaniya / CSSA badge as requested) */}
      <div className="text-center space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-black text-blue-950 tracking-tight">
          Cricket Fiesta &apos;27 Registration
        </h1>
        <p className="text-xs sm:text-sm text-slate-600">
          Register your team and submit your squad player lineup
        </p>
      </div>

      <MatchCountdownPanel
        match={countdownMatch}
        status={countdownStatus}
        isTeamMatch={countdownIsTeamMatch}
        isMatchDay={Boolean(registrationMatchDayFixture)}
        now={countdownNow}
      />

      {/* Stepper Progress Indicator */}
      <div className="bg-white border border-blue-100 rounded-2xl p-3 shadow-sm flex items-center justify-between gap-2 max-w-md mx-auto">
        <button
          type="button"
          onClick={() => setCurrentStep(1)}
          className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition ${
            currentStep === 1
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-blue-700 hover:bg-blue-50'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[11px]">
            1
          </span>
          <span>Team Details</span>
        </button>

        <div className="text-slate-300 font-bold">&rarr;</div>

        <button
          type="button"
          onClick={() => {
            if (teamName.trim() && shortName.trim()) {
              setCurrentStep(2);
            }
          }}
          disabled={!teamName.trim() || !shortName.trim()}
          className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition ${
            currentStep === 2
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-400 disabled:opacity-50'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[11px]">
            2
          </span>
          <span>Team Squad</span>
        </button>
      </div>

      {submitError && (
        <div className="p-4 bg-red-50 border border-red-300 rounded-2xl text-red-700 text-xs sm:text-sm flex items-start gap-2.5 shadow-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-600" />
          <span>{submitError}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* STEP 1: TEAM INFORMATION                                 */}
      {/* ======================================================== */}
      {currentStep === 1 && (
        <form onSubmit={handleGoToStep2} className="space-y-6">
          <div className="bg-white border border-blue-100 rounded-3xl p-4 sm:p-7 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-blue-100">
              <span className="text-xs font-extrabold text-blue-950 uppercase tracking-wider">
                Team Details
              </span>
              <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full flex-shrink-0">
                Rule: {requiredPlayerCount} Players Required
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Team Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-blue-950 uppercase tracking-wider">
                  Team Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Thunder Strikers, Software Titans"
                  value={teamName}
                  onChange={handleTeamNameChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm font-medium"
                />
              </div>

              {/* Short Code */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-blue-950 uppercase tracking-wider flex items-center justify-between">
                  <span>
                    Short Code (2-5 Chars) <span className="text-red-500">*</span>
                  </span>
                  {!isShortNameCustomized && shortName && (
                    <span className="text-[10px] text-blue-600 font-semibold normal-case">
                      (Auto-generated)
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  required
                  maxLength={5}
                  placeholder="e.g. TS, ST, KEL"
                  value={shortName}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setShortName(val);
                    setIsShortNameCustomized(val.length > 0);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm font-mono font-bold uppercase"
                />
              </div>

              {/* Academic Year Selector */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold text-blue-950 uppercase tracking-wider">
                  Academic Year / Batch <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {ACADEMIC_YEARS.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setAcademicYear(yr)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold transition border ${
                        academicYear === yr
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-white text-blue-950 border-blue-200 hover:bg-blue-50'
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme Color Picker */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold text-blue-950 uppercase tracking-wider flex items-center justify-between">
                  <span>Theme Color</span>
                  <span className="font-mono text-[11px] text-blue-700">{colorCode}</span>
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setColorCode(c.hex)}
                      style={{ backgroundColor: c.hex }}
                      className={`w-7 h-7 rounded-full border-2 transition transform hover:scale-110 shadow-sm ${
                        colorCode.toLowerCase() === c.hex.toLowerCase()
                          ? 'border-blue-950 ring-2 ring-blue-400 scale-110'
                          : 'border-white'
                      }`}
                      title={c.name}
                    />
                  ))}
                  <input
                    type="color"
                    value={colorCode}
                    onChange={(e) => setColorCode(e.target.value)}
                    className="w-7 h-7 rounded-full border border-blue-200 cursor-pointer overflow-hidden p-0"
                    title="Choose custom color"
                  />
                </div>
              </div>
            </div>

            {/* Team Logo Upload with 3MB Limit */}
            <div className="pt-3 border-t border-blue-50 space-y-2">
              <label className="text-xs font-bold text-blue-950 uppercase tracking-wider flex items-center justify-between">
                <span>Team Logo (Max 3MB)</span>
                <span className="text-slate-400 text-[11px] font-normal">PNG, JPG, WEBP • Max 3MB</span>
              </label>

              {logoError && (
                <p className="text-xs font-semibold text-red-600 bg-red-50 p-2.5 rounded-xl border border-red-200">
                  {logoError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row items-center gap-3">
                <label className="w-full sm:w-auto flex-1 flex flex-col items-center justify-center p-4 border-2 border-dashed border-blue-300 hover:border-blue-500 rounded-2xl cursor-pointer bg-blue-50/50 hover:bg-blue-50 transition">
                  <Upload className="w-5 h-5 text-blue-600 mb-1" />
                  <span className="text-xs font-bold text-blue-900">Upload Team Logo</span>
                  <span className="text-[10px] text-slate-500">Maximum 3MB</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                </label>

                {logoPreview && (
                  <div className="flex items-center gap-3 p-2.5 bg-white border border-blue-200 rounded-2xl shadow-sm">
                    <div className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-blue-300">
                      <img
                        src={logoPreview}
                        alt="Logo Preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-blue-950 block">Logo Attached</span>
                      <span className="text-[10px] text-green-700 bg-green-50 px-1.5 py-0.5 rounded font-semibold inline-block">
                        ✓ &lt;3MB
                      </span>
                      <button
                        type="button"
                        onClick={removeLogo}
                        className="text-xs text-red-600 hover:text-red-700 font-semibold block mt-0.5"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Next Button */}
          <button
            type="submit"
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-md hover:shadow-lg transition flex items-center justify-center gap-2"
          >
            <span>Next: Enter Team Squad Players</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      )}

      {/* ======================================================== */}
      {/* STEP 2: TEAM SQUAD PLAYERS (ONLY NAME & ROLE)            */}
      {/* ======================================================== */}
      {currentStep === 2 && (
        <form onSubmit={handleFinalSubmit} className="space-y-6">
          {/* Team Snapshot Banner */}
          <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-blue-700 text-white rounded-2xl p-4 flex items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <TeamLogo
                name={teamName}
                shortName={shortName}
                logoUrl={logoPreview}
                size={42}
                className="border-white"
              />
              <div className="min-w-0">
                <h3 className="font-bold text-sm text-white truncate">{teamName}</h3>
                <span className="text-xs text-blue-200">
                  {shortName} • {academicYear}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className="text-xs font-semibold bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-lg border border-white/20 transition flex items-center gap-1 flex-shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Edit Team</span>
            </button>
          </div>

          {/* Squad Players Card */}
          <div className="bg-white border border-blue-100 rounded-3xl p-4 sm:p-7 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-blue-100">
              <span className="text-xs font-extrabold text-blue-950 uppercase tracking-wider">
                Team Squad Lineup
              </span>

              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full border transition ${
                    players.length === requiredPlayerCount
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-blue-50 text-blue-700 border-blue-200'
                  }`}
                >
                  {players.length} / {requiredPlayerCount} Players
                </span>
              </div>
            </div>

            {/* Squad Size Guidance Banner */}
            <div
              className={`p-3.5 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition ${
                players.length === requiredPlayerCount
                  ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 font-semibold'
                  : 'bg-blue-50/60 border-blue-200 text-blue-950'
              }`}
            >
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 flex-shrink-0 text-blue-600" />
                <span>
                  {players.length === requiredPlayerCount
                    ? `✓ Perfect! Your squad has reached the exact required size of ${requiredPlayerCount} players.`
                    : `Tournament Rule: Exactly ${requiredPlayerCount} players required per team (${
                        requiredPlayerCount - players.length > 0
                          ? `${requiredPlayerCount - players.length} more player${
                              requiredPlayerCount - players.length > 1 ? 's' : ''
                            } needed`
                          : `${players.length - requiredPlayerCount} too many`
                      }).`}
                </span>
              </div>
              <span className="font-extrabold text-[11px] bg-white text-blue-900 px-2.5 py-1 rounded-lg border border-blue-200 shadow-sm self-start sm:self-auto flex-shrink-0">
                Rule: Exactly {requiredPlayerCount} Players
              </span>
            </div>

            {/* Batting Order Notice Banner */}
            <div className="p-3.5 rounded-2xl border-2 border-amber-300 bg-amber-50/90 text-amber-950 text-xs flex items-start gap-2.5 shadow-2xs">
              <ListOrdered className="w-4 h-4 flex-shrink-0 text-amber-700 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-extrabold block text-amber-950">
                  Important: Add Players in Your Official Batting Order!
                </span>
                <span className="text-amber-900 block leading-relaxed">
                  Enter members in the exact order they will bat (<strong>#1 &amp; #2 Openers</strong>, then #3, #4...). The live scoreboard uses this exact order so players never get mixed up during the match.
                </span>
              </div>
            </div>

            {/* Players Table / Rows */}
            <div className="space-y-3">
              {players.map((p, idx) => (
                <div
                  key={p.id}
                  className="p-3.5 sm:p-4 rounded-2xl border border-blue-100 bg-white hover:border-blue-300 transition shadow-sm space-y-2.5"
                >
                  {/* Top Bar inside Player Card: Batting Order Number, Role Selector, Reorder & Remove */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center flex-shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-extrabold text-blue-950">
                        Batting #{idx + 1}
                      </span>
                      {idx < 2 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Opener
                        </span>
                      )}
                    </div>

                    <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:flex-nowrap sm:justify-end">
                      {/* Reorder Up/Down Buttons */}
                      {players.length > 1 && (
                        <div className="flex flex-shrink-0 items-center border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => movePlayer(idx, 'up')}
                            className="p-1 text-slate-600 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-30 transition"
                            title="Move Up in Batting Order"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === players.length - 1}
                            onClick={() => movePlayer(idx, 'down')}
                            className="p-1 text-slate-600 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-30 transition border-l border-slate-200"
                            title="Move Down in Batting Order"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {/* Compact Role Selector */}
                      <div className="flex flex-shrink-0 items-center gap-1.5">
                        <label className="text-[11px] font-semibold text-slate-500 hidden sm:inline">Role:</label>
                        <select
                          value={p.role}
                          onChange={(e) => updatePlayerField(p.id, 'role', e.target.value)}
                          className="max-w-full px-2.5 py-1 sm:py-1.5 rounded-lg border border-blue-200 text-xs font-bold text-blue-800 bg-blue-50/80 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
                        >
                          <option value="Batsman">Batsman</option>
                          <option value="Bowler">Bowler</option>
                          <option value="All-Rounder">All-Rounder</option>
                          <option value="Wicket-Keeper">Wicket-Keeper</option>
                        </select>
                      </div>

                      {/* Delete Button */}
                      {players.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemovePlayer(p.id)}
                          aria-label={`Remove player ${idx + 1}`}
                          className="flex-shrink-0 p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition"
                          title="Remove Player"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Player Name Input (Full Width - 100% visible on mobile!) */}
                  <div>
                    <input
                      type="text"
                      required
                      placeholder={`Enter Player #${idx + 1} Full Name`}
                      value={p.name}
                      onChange={(e) => updatePlayerField(p.id, 'name', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm font-medium bg-slate-50/40 focus:bg-white placeholder:text-slate-400"
                    />
                  </div>

                  <fieldset>
                    <legend className="mb-2 text-[11px] font-bold text-slate-600">
                      Choose player avatar
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {PLAYER_AVATARS.map((avatarId) => (
                        <button
                          key={avatarId}
                          type="button"
                          aria-label={`Choose avatar ${avatarId} for player ${idx + 1}`}
                          aria-pressed={p.avatarId === avatarId}
                          onClick={() => updatePlayerAvatar(p.id, avatarId)}
                          className={`rounded-full p-0.5 transition focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                            p.avatarId === avatarId
                              ? 'ring-2 ring-blue-600 ring-offset-2'
                              : 'opacity-75 hover:opacity-100'
                          }`}
                        >
                          <PlayerAvatar
                            name={`Avatar ${avatarId}`}
                            photoUrl={`/avatars/player-${avatarId}.jpg`}
                            size={38}
                            className="border border-white shadow-sm"
                          />
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </div>
              ))}
            </div>

            {/* Add Player Button or Limit Reached */}
            {players.length < requiredPlayerCount ? (
              <button
                type="button"
                onClick={handleAddPlayer}
                className="w-full py-3.5 border-2 border-dashed border-blue-300 hover:border-blue-500 rounded-2xl text-blue-700 hover:bg-blue-50 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition bg-blue-50/40 active:scale-[0.99]"
              >
                <Plus className="w-4 h-4 text-blue-600" />
                <span>+ Add Player ({players.length + 1} of {requiredPlayerCount})</span>
              </button>
            ) : (
              <div className="w-full py-3.5 border-2 border-dashed border-emerald-300 rounded-2xl text-emerald-800 bg-emerald-50/60 font-bold text-xs sm:text-sm flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Squad Limit Reached ({requiredPlayerCount} of {requiredPlayerCount} Players)</span>
              </div>
            )}
          </div>

          {/* Action Buttons: Back & Final Register */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className="px-5 py-3.5 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 font-bold rounded-2xl text-sm transition flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Team Details</span>
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-3.5 bg-gradient-to-r from-blue-700 via-blue-600 to-blue-700 hover:from-blue-800 hover:to-blue-800 text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-lg hover:shadow-xl transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Registering Team &amp; Squad...</span>
                </>
              ) : (
                <>
                  <Trophy className="w-4 h-4" />
                  <span>Register Team &amp; Squad ({players.length}/{requiredPlayerCount})</span>
                  <CheckCircle2 className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
