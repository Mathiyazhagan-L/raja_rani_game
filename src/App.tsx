import React, { useState, useEffect } from 'react';
import {
  Crown,
  Users,
  Play,
  HelpCircle,
  ArrowLeft,
  Home,
  Copy,
  Check,
  Clock,
  Send,
  Trophy,
  RotateCcw,
  WifiOff,
  Lightbulb,
  Plus,
  Minus,
  CheckCircle2,
  Shield,
} from 'lucide-react';

type Screen =
  | 'splash'
  | 'home'
  | 'create'
  | 'join'
  | 'lobby'
  | 'pass'
  | 'role'
  | 'clues'
  | 'guess'
  | 'roundResult'
  | 'results'
  | 'howToPlay';

type GameMode = 'classic' | 'timeAttack';
type RoleId = 'raja' | 'rani' | 'mandhiri' | 'police' | 'thirudan';

interface RoleInfo {
  id: RoleId;
  title: string;
  emoji: string;
  image: string;
  points: number;
  subtitle: string;
}

const ROLES: Record<RoleId, RoleInfo> = {
  raja: {
    id: 'raja',
    title: 'Raja',
    emoji: '👑',
    image: '/assets/raja.jpg',
    points: 1000,
    subtitle: 'Openly call the Police and command them to catch the Thirudan!',
  },
  rani: {
    id: 'rani',
    title: 'Rani',
    emoji: '👸',
    image: '/assets/rani.jpg',
    points: 800,
    subtitle: 'Stay quiet and keep 800 points.',
  },
  mandhiri: {
    id: 'mandhiri',
    title: 'Mandhiri',
    emoji: '📜',
    image: '/assets/mandhiri.jpg',
    points: 700,
    subtitle: 'Stay quiet and keep 700 points.',
  },
  police: {
    id: 'police',
    title: 'Police',
    emoji: '👮',
    image: '/assets/police.jpg',
    points: 500,
    subtitle: 'Report to the Raja, interrogate suspects, and catch the Thirudan!',
  },
  thirudan: {
    id: 'thirudan',
    title: 'Thirudan',
    emoji: '🥷',
    image: '/assets/thirudan.jpg',
    points: 0,
    subtitle: 'Bluff! If Police guesses wrong, you steal 500 points!',
  },
};

interface Player {
  id: number;
  name: string;
  avatar: string;
  score: number;
  role?: RoleId;
}

interface Clue {
  id: number;
  playerName: string;
  avatar: string;
  text: string;
}

const AVATARS = ['🤴', '🧑', '👨', '🧔', '👩', '👧'];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getRolesForCount(count: number): RoleId[] {
  const pool: RoleId[] = ['raja', 'police', 'thirudan'];
  if (count >= 4) pool.push('mandhiri');
  if (count >= 5) pool.push('rani');
  if (count >= 6) pool.push('mandhiri');
  return pool.slice(0, count);
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('splash');
  const [mode, setMode] = useState<GameMode>('classic');
  const [playerCount, setPlayerCount] = useState(5);
  const [roomCode, setRoomCode] = useState('7284');
  const [hostName, setHostName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinName, setJoinName] = useState('');
  const [joinError, setJoinError] = useState('');
  const [copied, setCopied] = useState(false);

  const [players, setPlayers] = useState<Player[]>([]);
  const [revealIdx, setRevealIdx] = useState(0);
  const [clues, setClues] = useState<Clue[]>([]);
  const [clueInput, setClueInput] = useState('');
  const [selectedSuspectId, setSelectedSuspectId] = useState<number | null>(null);
  const [round, setRound] = useState(1);
  const [totalRounds] = useState(10);
  const [timer, setTimer] = useState(30);
  const [roleTimer, setRoleTimer] = useState(5);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [doubleStakes, setDoubleStakes] = useState(false);
  const [nervousBaitId, setNervousBaitId] = useState<number | null>(null);
  const [pickpocketBonus, setPickpocketBonus] = useState(0);

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      if (e.state?.screen) {
        setScreen(e.state.screen);
      } else {
        setScreen('home');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (window.history.state?.screen !== screen) {
      window.history.pushState({ screen }, '');
    }
  }, [screen]);

  useEffect(() => {
    if ((screen !== 'lobby' && screen !== 'guess') || !roomCode) return;
    const localName = (hostName || joinName).trim().toLowerCase();
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/rooms/${roomCode}`);
        if (res.ok) {
          const data = await res.json();
          setPlayers(data.players);
          if (screen === 'lobby' && data.screen === 'pass') {
            const myIdx = data.players.findIndex(
              (p: Player) => p.name.toLowerCase().replace(' (host)', '') === localName
            );
            setRevealIdx(myIdx >= 0 ? myIdx : 0);
            setRound(data.round || 1);
            setScreen('pass');
          } else if (screen === 'guess' && data.screen === 'roundResult') {
            setSelectedSuspectId(data.selectedSuspectId);
            setScreen('roundResult');
          }
        }
      } catch {
        // ignore polling error
      }
    }, 1500);
    return () => clearInterval(id);
  }, [screen, roomCode, hostName, joinName]);

  useEffect(() => {
    if (screen !== 'role') return;
    setRoleTimer(5);
    const interval = setInterval(() => {
      setRoleTimer((t) => {
        if (t <= 1) {
          clearInterval(interval);
          if (isOfflineMode && revealIdx + 1 < players.length) {
            setRevealIdx(revealIdx + 1);
            setScreen('pass');
          } else {
            setScreen('guess');
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [screen, revealIdx, players.length]);

  useEffect(() => {
    if (screen !== 'clues' && screen !== 'guess') return;
    const id = setInterval(() => {
      setTimer((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [screen]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const handleStartOffline = () => {
    setIsOfflineMode(true);
    setRoomCode('OFFLINE');
    setPlayers(
      Array.from({ length: 5 }, (_, i) => ({
        id: i + 1,
        name: `Player ${i + 1}`,
        avatar: AVATARS[i % AVATARS.length],
        score: 0,
      }))
    );
    setScreen('lobby');
  };

  const handleCreateRoom = async () => {
    setIsOfflineMode(false);
    if (!hostName.trim()) return;
    const code = String(Math.floor(1000 + Math.random() * 9000));
    setRoomCode(code);
    const hostPlayer: Player = {
      id: 1,
      name: `${hostName.trim()} (Host)`,
      avatar: AVATARS[0],
      score: 0,
    };
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, hostPlayer }),
      });
      if (res.ok) {
        const data = await res.json();
        setPlayers(data.players);
      } else {
        setPlayers([hostPlayer]);
      }
    } catch {
      setPlayers([hostPlayer]);
    }
    setScreen('lobby');
  };

  const handleJoinRoom = async () => {
    if (!joinName.trim() || !joinCode.trim()) return;
    const code = joinCode.trim();
    try {
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: joinName.trim(),
          avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setJoinError(data.error || 'Room not found! Please check the Room Code.');
        return;
      }
      setJoinError('');
      setRoomCode(code);
      setPlayers(data.players);
      setScreen('lobby');
    } catch {
      setJoinError('Cannot reach room server.');
    }
  };

  const startRound = async (currentPlayers: Player[], nextRound: number) => {
    if (!isOfflineMode) {
      try {
        const res = await fetch(`/api/rooms/${roomCode}/start`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ round: nextRound }),
        });
        if (res.ok) {
          const data = await res.json();
          setPlayers(data.players);
          const myIdx = data.players.findIndex(
            (p: Player) => p.name.toLowerCase().replace(' (host)', '') === myName
          );
          setRevealIdx(myIdx >= 0 ? myIdx : 0);
          setRound(nextRound);
          setScreen('pass');
          return;
        }
      } catch {
        // fallback to local
      }
    }
    const assigned = shuffle(getRolesForCount(currentPlayers.length));
    const updated = currentPlayers.map((p, idx) => ({
      ...p,
      name: p.name.trim() || `Player ${idx + 1}`,
      role: assigned[idx],
    }));
    setPlayers(updated);
    setRevealIdx(0);
    setRound(nextRound);
    setScreen('pass');
  };

  const handleSendClue = () => {
    if (!clueInput.trim()) return;
    const sender = players[clues.length % players.length];
    setClues((prev) => [
      ...prev,
      {
        id: Date.now(),
        playerName: sender.name,
        avatar: sender.avatar,
        text: clueInput.trim(),
      },
    ]);
    setClueInput('');
  };

  const handleSubmitGuess = async () => {
    if (selectedSuspectId === null) return;
    if (!isOfflineMode) {
      try {
        const res = await fetch(`/api/rooms/${roomCode}/arrest`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ suspectId: selectedSuspectId }),
        });
        if (res.ok) {
          const data = await res.json();
          setPlayers(data.players);
          setScreen('roundResult');
          return;
        }
      } catch {
        // fallback to local
      }
    }
    const thirudan = players.find((p) => p.role === 'thirudan');
    const isCorrect = thirudan?.id === selectedSuspectId;
    const mult = doubleStakes ? 2 : 1;

    const updated = players.map((p) => {
      let add = 0;
      if (p.role === 'police') {
        add = (isCorrect ? 600 : 500) * mult;
      } else if (p.role === 'thirudan') {
        add = (isCorrect ? 0 : 100 * mult) + pickpocketBonus;
      } else if (p.role) {
        add = ROLES[p.role].points * mult;
      }
      return { ...p, score: p.score + add };
    });

    setPlayers(updated);
    setScreen('roundResult');
  };

  const copyCode = () => {
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const rajaPlayer = players.find((p) => p.role === 'raja');
  const policePlayer = players.find((p) => p.role === 'police');
  const thiefPlayer = players.find((p) => p.role === 'thirudan');
  const isGuessCorrect = selectedSuspectId === thiefPlayer?.id;
  const myName = (hostName || joinName).trim().toLowerCase();
  const isLocalPolice =
    isOfflineMode ||
    !myName ||
    (policePlayer?.name.toLowerCase().replace(' (host)', '') === myName);
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="min-h-[100dvh] bg-[#BFDBFE] flex items-center justify-center p-0 sm:p-4 font-sans select-none">
      <div className="w-full sm:max-w-[400px] min-h-[100dvh] sm:min-h-[760px] sm:rounded-[32px] overflow-hidden shadow-2xl sm:border-4 border-[#2563EB] flex flex-col relative bg-[#BFDBFE] text-[#172554]">
        {/* 1. SPLASH SCREEN */}
        {screen === 'splash' && (
          <div
            onClick={() => setScreen('home')}
            className="flex-1 relative cursor-pointer select-none overflow-hidden bg-[#1e40af]"
          >
            <img
              src="/assets/splash-bg.jpg"
              alt="Raja Rani Splash"
              className="absolute inset-0 w-full h-full object-cover object-top scale-[1.08]"
            />
            <button
              onClick={() => setScreen('home')}
              aria-label="Tap to Start"
              className="absolute bottom-[10%] left-1/2 -translate-x-1/2 w-[62%] h-[9%] rounded-full bg-transparent"
            />
          </div>
        )}

        {/* 2. HOME MENU */}
        {screen === 'home' && (
          <div className="flex-1 relative select-none overflow-hidden bg-[#BFDBFE]">
            <img
              src="/assets/home-bg.jpg"
              alt="Raja Rani Home Menu"
              className="absolute inset-0 w-full h-full object-cover object-top scale-[1.08]"
            />
            <button
              onClick={() => setScreen('create')}
              aria-label="Create Room"
              className="absolute top-[49.5%] left-1/2 -translate-x-1/2 w-[50%] h-[8.5%] rounded-2xl bg-transparent cursor-pointer"
            />
            <button
              onClick={() => setScreen('join')}
              aria-label="Join Room"
              className="absolute top-[59.5%] left-1/2 -translate-x-1/2 w-[50%] h-[8.5%] rounded-2xl bg-transparent cursor-pointer"
            />
            <button
              onClick={() => setScreen('howToPlay')}
              aria-label="How to Play"
              className="absolute top-[69.5%] left-1/2 -translate-x-1/2 w-[50%] h-[8.5%] rounded-2xl bg-transparent cursor-pointer"
            />
          </div>
        )}

        {/* 3. CREATE ROOM */}
        {screen === 'create' && (
          <div className="flex-1 relative flex flex-col overflow-hidden bg-[#2563EB]">
            <img
              src="/assets/royal-bg.jpg"
              alt="Royal Background"
              className="absolute inset-0 w-full h-full object-cover object-top scale-[1.08]"
            />
            <div className="relative z-10 bg-[#2563EB] text-white px-4 py-4 flex items-center justify-between shadow-md border-b-2 border-[#FBCFE8]/40">
              <button onClick={() => setScreen('home')} className="p-1">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="font-bold text-lg">Create Room</h2>
              <button onClick={() => setScreen('home')} className="p-1">
                <Home className="w-5 h-5" />
              </button>
            </div>

            <div className="relative z-10 p-5 flex-1 flex flex-col justify-center">
              <div className="bg-white rounded-3xl border-4 border-[#EC4899] shadow-2xl p-5 space-y-4">
                <div className="text-center text-sm font-black text-[#172554]">
                  Choose Your Mode
                </div>

                <button
                  onClick={() => setMode('classic')}
                  className={`w-full p-3.5 rounded-2xl border-2 text-left flex items-center justify-between transition ${
                    mode === 'classic'
                      ? 'bg-[#BFDBFE]/40 border-[#2563EB] shadow-sm'
                      : 'bg-white border-[#2563EB]/15'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Users className="w-7 h-7 text-[#2563EB]" />
                    <div>
                      <div className="font-bold text-[#172554]">Classic Mode</div>
                      <div className="text-xs text-[#2563EB]">Find the Thirudan</div>
                    </div>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                      mode === 'classic'
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : 'border-[#2563EB]/30'
                    }`}
                  >
                    {mode === 'classic' && <Check className="w-3.5 h-3.5" />}
                  </div>
                </button>

                <button
                  onClick={() => setMode('timeAttack')}
                  className={`w-full p-3.5 rounded-2xl border-2 text-left flex items-center justify-between transition ${
                    mode === 'timeAttack'
                      ? 'bg-[#FBCFE8]/50 border-[#EC4899] shadow-sm'
                      : 'bg-white border-[#2563EB]/15'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Clock className="w-7 h-7 text-[#EC4899]" />
                    <div>
                      <div className="font-bold text-[#172554]">Time Attack</div>
                      <div className="text-xs text-[#EC4899]">
                        Find the Thirudan in 30s
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                      mode === 'timeAttack'
                        ? 'bg-[#EC4899] border-[#EC4899] text-white'
                        : 'border-[#2563EB]/30'
                    }`}
                  >
                    {mode === 'timeAttack' && <Check className="w-3.5 h-3.5" />}
                  </div>
                </button>

                <div className="pt-1 text-center space-y-1">
                  <div className="text-sm font-black text-[#172554]">Players</div>
                  <div className="inline-block bg-[#BFDBFE]/40 px-6 py-1.5 rounded-xl font-black text-base border-2 border-[#2563EB]/30 text-[#172554]">
                    5 Players
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-black text-[#172554]">Your Name</div>
                  <input
                    type="text"
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    placeholder="Enter Host Name"
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#BFDBFE]/40 border-2 border-[#2563EB]/30 text-sm font-bold text-[#172554] placeholder-[#172554]/40 focus:outline-none focus:border-[#EC4899]"
                  />
                </div>

                <button
                  onClick={handleCreateRoom}
                  disabled={!hostName.trim()}
                  className="w-full py-4 rounded-2xl bg-gradient-to-b from-[#f472b6] to-[#EC4899] disabled:opacity-50 text-white font-black text-lg shadow-[0_5px_0_#9d174d] active:translate-y-1 transition"
                >
                  Create Room (Online)
                </button>
                <button
                  onClick={handleStartOffline}
                  className="w-full py-3.5 rounded-2xl bg-[#2563EB] text-white font-black text-base shadow-[0_4px_0_#172554] active:translate-y-1 transition"
                >
                  📱 1-Phone Offline (Pass &amp; Play)
                </button>
                <div className="bg-[#BFDBFE]/40 rounded-xl p-2.5 text-center text-xs font-semibold text-[#172554]">
                  Share the Room Code with your friends
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3b. JOIN ROOM */}
        {screen === 'join' && (
          <div className="flex-1 relative flex flex-col overflow-hidden bg-[#2563EB]">
            <img
              src="/assets/royal-bg.jpg"
              alt="Royal Background"
              className="absolute inset-0 w-full h-full object-cover object-top scale-[1.08]"
            />
            <div className="relative z-10 bg-[#2563EB] text-white px-4 py-4 flex items-center justify-between shadow-md border-b-2 border-[#FBCFE8]/40">
              <button onClick={() => setScreen('home')} className="p-1">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="font-bold text-lg">Join Room</h2>
              <button onClick={() => setScreen('home')} className="p-1">
                <Home className="w-5 h-5" />
              </button>
            </div>
            <div className="relative z-10 p-6 flex-1 flex flex-col justify-center">
              <div className="bg-white rounded-3xl border-4 border-[#EC4899] shadow-2xl p-6 space-y-5 text-center">
                <div className="space-y-1">
                  <div className="text-3xl">🏰</div>
                  <h3 className="text-xl font-black text-[#172554]">Enter Room Code</h3>
                  <p className="text-xs text-[#2563EB] font-medium">
                    For Pass &amp; Play on one device, tap Create Room instead.
                  </p>
                </div>
                <input
                  type="text"
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  placeholder="Enter Your Name"
                  className="w-full text-center text-base font-bold py-3 rounded-2xl bg-[#BFDBFE]/40 border-2 border-[#2563EB] text-[#172554] placeholder-[#172554]/40 focus:outline-none focus:border-[#EC4899]"
                />
                <input
                  type="text"
                  maxLength={4}
                  value={joinCode}
                  onChange={(e) => {
                    setJoinCode(e.target.value);
                    setJoinError('');
                  }}
                  placeholder="7284"
                  className="w-full text-center text-3xl font-black tracking-[0.4em] py-4 rounded-2xl bg-[#BFDBFE]/40 border-2 border-[#2563EB] text-[#172554] focus:outline-none focus:border-[#EC4899]"
                />
                {joinError && (
                  <p className="text-xs font-bold text-rose-600">{joinError}</p>
                )}
                <button
                  onClick={handleJoinRoom}
                  disabled={!joinName.trim() || !joinCode.trim()}
                  className="w-full py-4 rounded-2xl bg-gradient-to-b from-[#f472b6] to-[#EC4899] disabled:opacity-50 text-white font-black text-lg shadow-[0_5px_0_#9d174d] active:translate-y-1 transition"
                >
                  Join Court
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 4. ROOM LOBBY */}
        {screen === 'lobby' && (
          <div className="flex-1 relative flex flex-col overflow-hidden bg-[#2563EB]">
            <img
              src="/assets/royal-bg.jpg"
              alt="Royal Background"
              className="absolute inset-0 w-full h-full object-cover object-top scale-[1.08]"
            />
            <div className="relative z-10 bg-[#2563EB] text-white px-4 py-3.5 flex items-center justify-between shadow-md border-b-2 border-[#FBCFE8]/40">
              <button onClick={() => setScreen('create')} className="p-1">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="font-bold text-lg">Room Lobby</h2>
              <button onClick={() => setScreen('home')} className="p-1">
                <Home className="w-5 h-5" />
              </button>
            </div>

            <div className="relative z-10 p-4 flex-1 flex flex-col justify-between gap-3">
              <div className="bg-white rounded-3xl border-4 border-[#EC4899] shadow-xl p-4 text-center relative">
                <div className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  Room Code
                </div>
                <div className="text-4xl font-black tracking-[0.25em] text-[#172554]">
                  {roomCode}
                </div>
                <button
                  onClick={copyCode}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-xl bg-[#BFDBFE]/50 hover:bg-[#BFDBFE] text-[#2563EB]"
                  title="Copy Code"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <div className="bg-white rounded-3xl border-4 border-[#2563EB] shadow-xl p-4 flex flex-col space-y-2.5">
                <div className="text-center text-xs font-extrabold uppercase tracking-wider text-[#172554]">
                  Players ({players.length}/5)
                </div>

                <div className="space-y-2">
                  {players.map((p, idx) => (
                    <div
                      key={p.id}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl border-2 ${
                        idx === 0
                          ? 'bg-[#FBCFE8]/40 border-[#EC4899]'
                          : 'bg-[#BFDBFE]/25 border-[#2563EB]/20'
                      }`}
                    >
                      <span className="text-xl">{p.avatar}</span>
                      {isOfflineMode ? (
                        <input
                          type="text"
                          value={p.name}
                          onChange={(e) => {
                            const next = [...players];
                            next[idx] = { ...next[idx], name: e.target.value };
                            setPlayers(next);
                          }}
                          className="bg-transparent font-bold text-sm text-[#172554] flex-1 focus:outline-none"
                        />
                      ) : (
                        <span className="font-bold text-sm text-[#172554] flex-1">
                          {p.name}
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-extrabold tracking-wide">
                        READY
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {isOfflineMode || hostName.trim() ? (
                <button
                  onClick={() => startRound(players, 1)}
                  className="w-full py-4 rounded-2xl bg-gradient-to-b from-[#f472b6] to-[#EC4899] text-white font-black text-lg shadow-[0_5px_0_#9d174d] active:translate-y-1 transition"
                >
                  Start Game
                </button>
              ) : (
                <div className="w-full py-4 rounded-2xl bg-white border-2 border-[#2563EB]/30 text-center text-sm font-bold text-[#172554]">
                  Waiting for Host to start the game...
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5a. FACE-DOWN ROYAL CARD */}
        {screen === 'pass' && players[revealIdx] && (
          <div className="flex-1 relative bg-[#2563EB] text-white flex flex-col items-center justify-center p-6 text-center overflow-hidden">
            <img
              src="/assets/royal-bg.jpg"
              alt="Royal Background"
              className="absolute inset-0 w-full h-full object-cover object-top scale-[1.08]"
            />
            <button
              onClick={() => setScreen('role')}
              className="relative z-10 w-60 h-80 rounded-3xl bg-gradient-to-br from-[#2563EB] via-[#1d4ed8] to-[#172554] border-4 border-[#fde047] shadow-[0_12px_30px_rgba(0,0,0,0.5)] flex flex-col items-center justify-center gap-4 active:scale-95 transition cursor-pointer overflow-hidden"
            >
              <div className="absolute inset-3 rounded-2xl border-2 border-dashed border-[#fde047]/50 pointer-events-none" />
              <div className="text-6xl drop-shadow">👑</div>
              <div className="text-xl font-black tracking-widest text-[#fde047]">
                {isOfflineMode ? players[revealIdx].name : 'RAJA RANI'}
              </div>
              <div className="text-xs font-bold text-white/80 bg-[#EC4899] px-4 py-1 rounded-full">
                TAP TO FLIP
              </div>
            </button>
          </div>
        )}

        {/* 5b. YOUR ROLE */}
        {screen === 'role' && players[revealIdx]?.role && (
          <div className="flex-1 relative select-none overflow-hidden bg-gradient-to-b from-[#1e40af] via-[#2563EB] to-[#172554] flex flex-col items-center justify-between p-5 text-center">
            <div className="w-full flex flex-col items-center space-y-1.5 pt-2">
              <div className="bg-gradient-to-b from-[#f472b6] to-[#EC4899] text-[#fde047] font-black text-2xl px-8 py-2 rounded-2xl shadow-[0_4px_0_#9d174d] border-2 border-[#fde047]">
                👑 YOUR ROLE! 👑
              </div>
              <div className="bg-white px-4 py-1 rounded-full text-xs font-extrabold text-[#172554] shadow">
                Round {round} of {totalRounds} • Room #{roomCode} • {roleTimer}s
              </div>
            </div>

            <div className="w-full bg-white rounded-3xl border-4 border-[#EC4899] shadow-2xl p-4 flex flex-col items-center space-y-2">
              <div className="bg-[#fde047] text-[#172554] font-black text-xs px-4 py-1 rounded-full">
                {ROLES[players[revealIdx].role!].title.toUpperCase()} • {ROLES[players[revealIdx].role!].points} PTS
              </div>
              <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-[#2563EB] bg-[#2563EB]">
                <img
                  src={ROLES[players[revealIdx].role!].image}
                  alt={ROLES[players[revealIdx].role!].title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-lg font-black text-[#172554]">
                YOU ARE THE {ROLES[players[revealIdx].role!].title.toUpperCase()}!
              </div>
            </div>

            <button
              onClick={() => {
                if (isOfflineMode && revealIdx + 1 < players.length) {
                  setRevealIdx(revealIdx + 1);
                  setScreen('pass');
                } else {
                  setScreen('guess');
                }
              }}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-[#f472b6] to-[#EC4899] text-white font-black text-lg shadow-[0_5px_0_#9d174d] active:translate-y-1 transition"
            >
              GOT IT! ({roleTimer}s)
            </button>
          </div>
        )}

        {/* 6. CLUES SCREEN */}
        {screen === 'clues' && (
          <div className="flex-1 flex flex-col">
            <div className="bg-[#2563EB] text-white px-4 py-3.5 flex items-center justify-between shadow">
              <div className="flex items-center gap-2 font-bold">
                <Crown className="w-5 h-5 text-amber-400" /> Raja Rani
              </div>
              <div className="flex items-center gap-1.5 text-sm font-bold bg-black/30 px-3 py-1 rounded-full">
                <Clock className="w-4 h-4 text-amber-300" /> {formatTime(timer)}
              </div>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-[#2563EB]/10 space-y-1">
                <div className="flex items-center gap-2 font-bold text-xs text-[#2563EB]">
                  <Crown className="w-4 h-4 text-amber-500" />
                  Raja: {rajaPlayer?.name} • Police: {policePlayer?.name}
                </div>
                <div className="font-bold text-sm text-[#172554]">
                  Courtroom Interrogation — Catch the Thirudan!
                </div>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto max-h-80 pr-1">
                {clues.map((c) => (
                  <div
                    key={c.id}
                    className="bg-white rounded-2xl px-3.5 py-2.5 shadow-sm border border-[#2563EB]/10 flex items-center gap-3"
                  >
                    <span className="text-2xl">{c.avatar}</span>
                    <div>
                      <div className="text-[11px] font-bold text-[#2563EB]/70">
                        {c.playerName}
                      </div>
                      <div className="text-sm text-[#172554]">{c.text}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={clueInput}
                    onChange={(e) => setClueInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendClue()}
                    placeholder="Type a clue..."
                    className="flex-1 bg-white border border-[#2563EB]/20 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2563EB]"
                  />
                  <button
                    onClick={handleSendClue}
                    className="px-4 rounded-xl bg-[#2563EB] text-white font-bold flex items-center gap-1.5"
                  >
                    <Send className="w-4 h-4" /> Send
                  </button>
                </div>
                <button
                  onClick={() => setScreen('guess')}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-[#172554] font-extrabold shadow"
                >
                  Vote: Who is the Thief?
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 7. WHO IS THE THIEF? */}
        {screen === 'guess' && (
          <div className="flex-1 relative flex flex-col overflow-hidden bg-[#2563EB]">
            <img
              src="/assets/royal-bg.jpg"
              alt="Royal Background"
              className="absolute inset-0 w-full h-full object-cover object-top scale-[1.08]"
            />
            <div className="relative z-10 bg-[#2563EB] text-white px-4 py-3.5 flex items-center justify-between shadow-md border-b-2 border-[#FBCFE8]/40">
              <div className="flex items-center gap-2 font-bold">
                <Crown className="w-5 h-5 text-[#fde047]" /> Raja Rani
              </div>
              <div className="text-xs font-extrabold bg-[#EC4899] px-3 py-1 rounded-full">
                Round {round} / {totalRounds}
              </div>
            </div>

            <div className="relative z-10 p-5 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                {policePlayer && (
                  <div className="bg-white rounded-3xl border-4 border-[#EC4899] p-3.5 flex items-center gap-3.5 shadow-xl">
                    <img
                      src="/assets/police.jpg"
                      alt="Police"
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-[#2563EB]"
                    />
                    <div className="text-left">
                      <div className="text-xs font-extrabold uppercase text-[#EC4899]">
                        Police • 500 PTS
                      </div>
                      <div className="font-black text-lg text-[#172554]">
                        {policePlayer.name}
                      </div>
                    </div>
                  </div>
                )}

                <h2 className="text-2xl font-black text-center text-white drop-shadow-[0_2px_0_#172554]">
                  Who is the Thirudan?
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  {players
                    .filter((p) => p.id !== rajaPlayer?.id && p.id !== policePlayer?.id)
                    .map((p) => {
                      const selected = selectedSuspectId === p.id;
                      return (
                        <button
                          key={p.id}
                          onClick={() => isLocalPolice && setSelectedSuspectId(p.id)}
                          disabled={!isLocalPolice}
                          className={`p-4 rounded-3xl border-4 flex flex-col items-center gap-2.5 relative transition shadow-lg ${
                            selected
                              ? 'bg-[#FBCFE8] border-[#fde047] scale-[1.02]'
                              : nervousBaitId === p.id
                                ? 'bg-amber-50 border-amber-400 animate-pulse'
                                : 'bg-white border-[#2563EB]'
                          } ${!isLocalPolice ? 'opacity-90 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          {selected && (
                            <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#EC4899] text-white flex items-center justify-center shadow">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          )}
                          <div className="w-14 h-14 rounded-full bg-gradient-to-b from-[#2563EB] to-[#172554] border-2 border-[#fde047] flex items-center justify-center text-2xl font-black text-[#fde047] shadow-inner">
                            ?
                          </div>
                          <span className="font-extrabold text-sm text-[#172554] truncate max-w-full">
                            {p.name}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>

              {isLocalPolice ? (
                <button
                  onClick={handleSubmitGuess}
                  disabled={selectedSuspectId === null}
                  className="w-full py-4 rounded-2xl bg-gradient-to-b from-[#f472b6] to-[#EC4899] disabled:opacity-50 text-white font-black text-lg shadow-[0_5px_0_#9d174d] active:translate-y-1 transition"
                >
                  Arrest Suspect
                </button>
              ) : (
                <div className="w-full py-4 rounded-2xl bg-white border-4 border-[#EC4899] text-center text-sm font-extrabold text-[#172554] shadow-xl">
                  Waiting for {policePlayer?.name} (Police) to arrest...
                </div>
              )}
            </div>
          </div>
        )}

        {/* 8. ROUND RESULT (CORRECT / WRONG) */}
        {screen === 'roundResult' && (
          <div className="flex-1 bg-gradient-to-b from-[#2563EB] via-[#172554] to-[#172554] text-white flex flex-col items-center justify-between p-6 text-center">
            <div className="bg-gradient-to-r from-amber-400 to-yellow-500 text-[#172554] font-black text-2xl px-8 py-2.5 rounded-2xl shadow-lg mt-6">
              {isGuessCorrect ? 'Police Caught Him!' : 'Thirudan Escaped!'}
            </div>

            <div className="w-44 h-44 rounded-3xl overflow-hidden border-4 border-[#FBCFE8] shadow-[0_8px_0_#172554] bg-[#2563EB]">
              <img
                src="/assets/thirudan.jpg"
                alt="Thirudan"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="bg-[#FFFFFF] text-[#172554] rounded-2xl px-6 py-4 w-full shadow-xl space-y-1">
              <div className="text-sm font-bold text-[#2563EB]/80">The Thirudan was</div>
              <div className="text-3xl font-black text-[#2563EB]">
                {thiefPlayer?.name}
              </div>
              <div className="text-xs text-[#2563EB]/70">
                {isGuessCorrect
                  ? `${policePlayer?.name} caught the Thirudan! (+100 Bonus PTS)`
                  : `Thirudan got +100 PTS!`}
              </div>
            </div>

            <button
              onClick={() => {
                if (round >= totalRounds) {
                  setScreen('results');
                } else {
                  startRound(players, round + 1);
                }
              }}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-[#172554] font-extrabold text-lg shadow-xl mb-2"
            >
              {round >= totalRounds ? 'Game Results' : 'Next Round'}
            </button>
          </div>
        )}

        {/* 9. GAME RESULTS */}
        {screen === 'results' && (
          <div className="flex-1 bg-gradient-to-b from-[#2563EB] via-[#172554] to-[#172554] text-white flex flex-col items-center justify-between p-6">
            <div className="text-center space-y-2 mt-4">
              <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
              <div className="bg-gradient-to-r from-amber-400 to-yellow-500 text-[#172554] font-black text-2xl px-8 py-2 rounded-2xl shadow-lg">
                Game Results
              </div>
            </div>

            <div className="w-full space-y-2.5 my-4">
              {sortedPlayers.map((p, idx) => (
                <div
                  key={p.id}
                  className="bg-[#FFFFFF] text-[#172554] rounded-2xl px-4 py-3 flex items-center justify-between shadow"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-amber-400 text-[#172554] font-black text-sm flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="text-2xl">{p.avatar}</span>
                    <div>
                      <div className="font-bold text-sm">{p.name}</div>
                      <div className="text-[11px] text-[#2563EB]/70">
                        {p.role ? ROLES[p.role].title : ''}
                      </div>
                    </div>
                  </div>
                  <div className="font-black text-xl text-[#2563EB]">{p.score}</div>
                </div>
              ))}
            </div>

            <div className="w-full space-y-2.5 pb-2">
              <button
                onClick={() =>
                  startRound(
                    players.map((p) => ({ ...p, score: 0 })),
                    1
                  )
                }
                className="w-full py-3.5 rounded-2xl bg-[#2563EB] border border-amber-400/30 text-white font-bold flex items-center justify-center gap-2 shadow-lg"
              >
                <RotateCcw className="w-4 h-4" /> Play Again
              </button>
              <button
                onClick={() => setScreen('home')}
                className="w-full py-3.5 rounded-2xl bg-[#FFFFFF] text-[#172554] font-bold flex items-center justify-center gap-2 shadow-lg"
              >
                <Home className="w-4 h-4" /> Back to Menu
              </button>
            </div>
          </div>
        )}

        {/* 10. HOW TO PLAY */}
        {screen === 'howToPlay' && (
          <div className="flex-1 flex flex-col">
            <div className="bg-[#2563EB] text-white px-4 py-4 flex items-center gap-3 shadow">
              <button onClick={() => setScreen('home')} className="p-1">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="font-bold text-lg">How to Play</h2>
            </div>

            <div className="p-5 flex-1 space-y-3 overflow-y-auto">
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#2563EB]/10 flex items-center gap-3.5">
                <span className="text-4xl">👑</span>
                <div>
                  <div className="font-bold text-[#172554]">King</div>
                  <div className="text-xs text-[#2563EB]/80">
                    Give clues to find the Thief.
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#2563EB]/10 flex items-center gap-3.5">
                <span className="text-4xl">🥷</span>
                <div>
                  <div className="font-bold text-[#172554]">Thief</div>
                  <div className="text-xs text-[#2563EB]/80">
                    Blend in and avoid being caught.
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#2563EB]/10 flex items-center gap-3.5">
                <Shield className="w-9 h-9 text-[#2563EB] shrink-0" />
                <div>
                  <div className="font-bold text-[#172554]">Others</div>
                  <div className="text-xs text-[#2563EB]/80">
                    Guess who the Thief is based on the clues.
                  </div>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <div className="font-bold text-sm text-[#2563EB] text-center">
                  Game Features
                </div>
                <div className="space-y-1.5 text-xs text-[#172554]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Play with 3–6 Players
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Offline Pass &amp; Play Multiplayer
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Fun &amp; Easy to Learn
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
