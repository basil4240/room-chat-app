const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

export type Session = {
  accessToken: string;
  user: {
    id: string;
    email: string;
    username: string;
    role: 'USER' | 'ADMIN';
    status: 'ACTIVE' | 'BANNED';
  };
};

export async function api<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<T>;
}
