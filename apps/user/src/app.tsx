import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Hash, LogIn, Plus, Send, UserPlus } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import { api, Session } from './lib/api';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:4000';

type Room = {
  id: string;
  name: string;
  description: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  _count?: { messages: number; members: number };
};

type Message = {
  id: string;
  roomId: string;
  content: string;
  createdAt: string;
  sender: { id: string; username: string };
};

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  const [messageDraft, setMessageDraft] = useState('');
  const socketRef = useRef<Socket | null>(null);
  const activeRoomIdRef = useRef<string | null>(null);

  useEffect(() => {
    activeRoomIdRef.current = activeRoom?.id ?? null;
  }, [activeRoom]);

  useEffect(() => {
    if (!session) return;

    const socket = io(SOCKET_URL, {
      auth: { token: session.accessToken },
    });

    socketRef.current = socket;
    socket.on('message:new', (message: Message) => {
      if (message.roomId === activeRoomIdRef.current) {
        setMessages((current) => [...current, message]);
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [session]);

  async function loadRooms(token = session?.accessToken) {
    if (!token) return;
    setRooms(await api<Room[]>('/rooms', {}, token));
  }

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const data = new FormData(event.currentTarget);
    const path = mode === 'login' ? '/auth/login' : '/auth/register';
    try {
      const nextSession = await api<Session>(path, {
        method: 'POST',
        body: JSON.stringify({
          email: data.get('email'),
          username: data.get('username'),
          password: data.get('password'),
        }),
      });
      setSession(nextSession);
      await loadRooms(nextSession.accessToken);
    } catch {
      setError('Could not sign in with those details.');
    }
  }

  async function createRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    await api<Room>(
      '/rooms',
      {
        method: 'POST',
        body: JSON.stringify({
          name: data.get('name'),
          description: data.get('description'),
        }),
      },
      session.accessToken,
    );
    form.reset();
    await loadRooms();
  }

  async function openRoom(room: Room) {
    if (!session) return;
    setActiveRoom(room);
    socketRef.current?.emit('room:join', { roomId: room.id });
    setMessages(await api<Message[]>(`/rooms/${room.id}/messages`, {}, session.accessToken));
  }

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeRoom || !messageDraft.trim()) return;

    socketRef.current?.emit('message:send', {
      roomId: activeRoom.id,
      content: messageDraft.trim(),
    });
    setMessageDraft('');
  }

  const selectedRoomName = useMemo(() => activeRoom?.name ?? 'Select a room', [activeRoom]);

  if (!session) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-4">
        <form onSubmit={handleAuth} className="w-full max-w-sm rounded-lg border border-border bg-white p-6 shadow-soft">
          <div className="mb-6 flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-md bg-primary text-white">
              {mode === 'login' ? <LogIn size={20} /> : <UserPlus size={20} />}
            </div>
            <div>
              <h1 className="text-xl font-semibold">{mode === 'login' ? 'User login' : 'Create account'}</h1>
              <p className="text-sm text-slate-500">Join public chat rooms once approved by admins.</p>
            </div>
          </div>
          <div className="space-y-3">
            {mode === 'register' ? <input className="w-full rounded-md border border-border px-3 py-2" name="username" placeholder="Username" /> : null}
            <input className="w-full rounded-md border border-border px-3 py-2" name="email" placeholder="Email" type="email" />
            <input className="w-full rounded-md border border-border px-3 py-2" name="password" placeholder="Password" type="password" />
          </div>
          {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
          <button className="mt-5 w-full rounded-md bg-primary px-4 py-2 font-medium text-white" type="submit">
            {mode === 'login' ? 'Sign in' : 'Register'}
          </button>
          <button className="mt-3 w-full text-sm text-slate-600" type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'Need an account?' : 'Already registered?'}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen grid-cols-[320px_1fr] bg-background">
      <aside className="border-r border-border bg-white p-4">
        <div className="mb-5 flex items-center justify-between">
          <h1 className="text-lg font-semibold">Rooms</h1>
          <button onClick={() => void loadRooms()} className="rounded-md border border-border px-3 py-1 text-sm">Refresh</button>
        </div>
        <form onSubmit={createRoom} className="mb-5 rounded-lg border border-border p-3">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium"><Plus size={16} /> Request room</div>
          <input className="mb-2 w-full rounded-md border border-border px-3 py-2 text-sm" name="name" placeholder="Room name" />
          <textarea className="mb-2 min-h-20 w-full rounded-md border border-border px-3 py-2 text-sm" name="description" placeholder="Description" />
          <button className="w-full rounded-md bg-foreground px-3 py-2 text-sm font-medium text-white">Submit for approval</button>
        </form>
        <div className="space-y-2">
          {rooms.map((room) => (
            <button key={room.id} onClick={() => void openRoom(room)} className="w-full rounded-md border border-border p-3 text-left hover:border-primary">
              <div className="flex items-center gap-2 font-medium"><Hash size={16} /> {room.name}</div>
              <p className="mt-1 line-clamp-2 text-sm text-slate-500">{room.description || 'No description yet.'}</p>
            </button>
          ))}
        </div>
      </aside>
      <section className="flex min-h-screen flex-col">
        <header className="border-b border-border bg-white px-6 py-4">
          <h2 className="text-xl font-semibold">{selectedRoomName}</h2>
        </header>
        <div className="flex-1 space-y-3 overflow-auto p-6">
          {messages.map((message) => (
            <article key={message.id} className="max-w-2xl rounded-lg bg-white p-3 shadow-sm">
              <div className="mb-1 text-sm font-medium">{message.sender.username}</div>
              <p className="text-sm text-slate-700">{message.content}</p>
            </article>
          ))}
        </div>
        <form onSubmit={sendMessage} className="flex gap-2 border-t border-border bg-white p-4">
          <input
            disabled={!activeRoom}
            value={messageDraft}
            onChange={(event) => setMessageDraft(event.target.value)}
            className="flex-1 rounded-md border border-border px-3 py-2 disabled:bg-slate-100"
            placeholder={activeRoom ? `Message ${activeRoom.name}` : 'Select a room to start chatting'}
          />
          <button
            disabled={!activeRoom || !messageDraft.trim()}
            className="grid h-10 w-10 place-items-center rounded-md bg-primary text-white disabled:opacity-40"
            title="Send message"
          >
            <Send size={18} />
          </button>
        </form>
      </section>
    </main>
  );
}
