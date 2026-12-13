import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'dist')));

const rooms = new Map();

app.post('/api/rooms', (req, res) => {
  const { code, hostPlayer } = req.body;
  if (!code || !hostPlayer) return res.status(400).json({ error: 'Missing data' });
  rooms.set(code, {
    code,
    players: [hostPlayer],
    screen: 'lobby',
    round: 1,
    selectedSuspectId: null,
  });
  res.json(rooms.get(code));
});

app.get('/api/rooms/:code', (req, res) => {
  const room = rooms.get(req.params.code);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json(room);
});

app.post('/api/rooms/:code/join', (req, res) => {
  const room = rooms.get(req.params.code);
  if (!room) return res.status(404).json({ error: 'Room not found! Please check the Room Code.' });
  const { name, avatar } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  const newPlayer = {
    id: room.players.length + 1,
    name,
    avatar,
    score: 0,
  };
  room.players.push(newPlayer);
  res.json(room);
});

app.post('/api/rooms/:code/start', (req, res) => {
  const room = rooms.get(req.params.code);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  const roles = ['raja', 'rani', 'mandhiri', 'police', 'thirudan'];
  for (let i = roles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [roles[i], roles[j]] = [roles[j], roles[i]];
  }
  room.players = room.players.map((p, idx) => ({
    ...p,
    role: roles[idx % roles.length],
  }));
  room.screen = 'pass';
  room.round = req.body?.round || 1;
  res.json(room);
});

app.post('/api/rooms/:code/arrest', (req, res) => {
  const room = rooms.get(req.params.code);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  const { suspectId } = req.body;
  const thirudan = room.players.find((p) => p.role === 'thirudan');
  const isCorrect = thirudan?.id === suspectId;
  const ptsMap = { raja: 1000, rani: 800, mandhiri: 700, police: 500, thirudan: 0 };

  room.players = room.players.map((p) => {
    let add = 0;
    if (p.role === 'police') add = isCorrect ? 600 : 500;
    else if (p.role === 'thirudan') add = isCorrect ? 0 : 100;
    else if (p.role) add = ptsMap[p.role] ?? 0;
    return { ...p, score: (p.score || 0) + add };
  });
  room.selectedSuspectId = suspectId;
  room.screen = 'roundResult';
  res.json(room);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Raja Rani server running on port ${PORT}`);
});
