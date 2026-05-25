import { FormEvent, useState } from 'react';
import { Ban, Check, DoorOpen, LayoutDashboard, LogIn, Shield, Trash2, X } from 'lucide-react';
import { api, Session } from './lib/api';

type User = {
  id: string;
  email: string;
  username: string;
  role: 'USER' | 'ADMIN';
  status: 'ACTIVE' | 'BANNED';
  createdAt: string;
};

type Room = {
  id: string;
  name: string;
  description: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdBy: { username: string };
  _count: { messages: number; members: number };
};

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [error, setError] = useState('');

  async function loadAdminData(token = session?.accessToken) {
    if (!token) return;
    const [nextUsers, nextRooms] = await Promise.all([
      api<User[]>('/admin/users', {}, token),
      api<Room[]>('/admin/rooms', {}, token),
    ]);
    setUsers(nextUsers);
    setRooms(nextRooms);
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const data = new FormData(event.currentTarget);

    try {
      const nextSession = await api<Session>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: data.get('email'),
          password: data.get('password'),
        }),
      });
      if (nextSession.user.role !== 'ADMIN') {
        setError('This account is not an admin.');
        return;
      }
      setSession(nextSession);
      await loadAdminData(nextSession.accessToken);
    } catch {
      setError('Could not sign in as admin.');
    }
  }

  async function createRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    await api('/admin/rooms', {
      method: 'POST',
      body: JSON.stringify({ name: data.get('name'), description: data.get('description') }),
    }, session.accessToken);
    form.reset();
    await loadAdminData();
  }

  async function moderateRoom(roomId: string, action: 'approve' | 'reject' | 'delete') {
    if (!session) return;
    await api(`/admin/rooms/${roomId}${action === 'delete' ? '' : `/${action}`}`, {
      method: action === 'delete' ? 'DELETE' : 'PATCH',
    }, session.accessToken);
    await loadAdminData();
  }

  async function banUser(userId: string) {
    if (!session) return;
    await api(`/admin/users/${userId}/ban`, { method: 'PATCH' }, session.accessToken);
    await loadAdminData();
  }

  if (!session) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-4">
        <form onSubmit={handleLogin} className="w-full max-w-sm rounded-lg border border-border bg-white p-6 shadow-soft">
          <div className="mb-6 flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-md bg-primary text-white"><Shield size={20} /></div>
            <div>
              <h1 className="text-xl font-semibold">Admin login</h1>
              <p className="text-sm text-slate-500">Moderate rooms, users, and messages.</p>
            </div>
          </div>
          <div className="space-y-3">
            <input className="w-full rounded-md border border-border px-3 py-2" name="email" placeholder="Email" type="email" />
            <input className="w-full rounded-md border border-border px-3 py-2" name="password" placeholder="Password" type="password" />
          </div>
          {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
          <button className="mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 font-medium text-white">
            <LogIn size={18} /> Sign in
          </button>
        </form>
      </main>
    );
  }

  const pendingRooms = rooms.filter((room) => room.status === 'PENDING').length;

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <LayoutDashboard size={22} />
            <h1 className="text-xl font-semibold">Room Chat Admin</h1>
          </div>
          <button onClick={() => void loadAdminData()} className="rounded-md border border-border px-3 py-2 text-sm">Refresh</button>
        </div>
      </header>
      <section className="grid gap-4 p-6 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-white p-4 shadow-soft">
          <div className="text-sm text-slate-500">Pending rooms</div>
          <div className="mt-2 text-3xl font-semibold">{pendingRooms}</div>
        </div>
        <div className="rounded-lg border border-border bg-white p-4 shadow-soft">
          <div className="text-sm text-slate-500">Users</div>
          <div className="mt-2 text-3xl font-semibold">{users.length}</div>
        </div>
        <div className="rounded-lg border border-border bg-white p-4 shadow-soft">
          <div className="text-sm text-slate-500">Rooms</div>
          <div className="mt-2 text-3xl font-semibold">{rooms.length}</div>
        </div>
      </section>
      <section className="grid gap-6 px-6 pb-6 lg:grid-cols-[1fr_380px]">
        <div className="rounded-lg border border-border bg-white shadow-soft">
          <div className="border-b border-border p-4 font-semibold">Rooms</div>
          <div className="divide-y divide-border">
            {rooms.map((room) => (
              <article key={room.id} className="flex items-center justify-between gap-4 p-4">
                <div>
                  <div className="flex items-center gap-2 font-medium"><DoorOpen size={17} /> {room.name}</div>
                  <p className="mt-1 text-sm text-slate-500">{room.status} by {room.createdBy.username}</p>
                </div>
                <div className="flex gap-2">
                  {room.status === 'PENDING' ? (
                    <>
                      <button title="Approve" onClick={() => void moderateRoom(room.id, 'approve')} className="grid h-9 w-9 place-items-center rounded-md border border-border text-primary"><Check size={16} /></button>
                      <button title="Reject" onClick={() => void moderateRoom(room.id, 'reject')} className="grid h-9 w-9 place-items-center rounded-md border border-border text-red-600"><X size={16} /></button>
                    </>
                  ) : null}
                  <button title="Delete" onClick={() => void moderateRoom(room.id, 'delete')} className="grid h-9 w-9 place-items-center rounded-md border border-border text-red-600"><Trash2 size={16} /></button>
                </div>
              </article>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <form onSubmit={createRoom} className="rounded-lg border border-border bg-white p-4 shadow-soft">
            <div className="mb-3 font-semibold">Create default room</div>
            <input className="mb-2 w-full rounded-md border border-border px-3 py-2 text-sm" name="name" placeholder="Room name" />
            <input className="mb-3 w-full rounded-md border border-border px-3 py-2 text-sm" name="description" placeholder="Description" />
            <button className="w-full rounded-md bg-primary px-3 py-2 text-sm font-medium text-white">Create approved room</button>
          </form>
          <div className="rounded-lg border border-border bg-white shadow-soft">
            <div className="border-b border-border p-4 font-semibold">Users</div>
            <div className="divide-y divide-border">
              {users.map((user) => (
                <article key={user.id} className="flex items-center justify-between gap-3 p-4">
                  <div>
                    <div className="font-medium">{user.username}</div>
                    <div className="text-sm text-slate-500">{user.role} | {user.status}</div>
                  </div>
                  <button title="Ban user" disabled={user.status === 'BANNED'} onClick={() => void banUser(user.id)} className="grid h-9 w-9 place-items-center rounded-md border border-border text-red-600 disabled:opacity-35">
                    <Ban size={16} />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
