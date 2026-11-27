import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined);
const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined) ||
  (window.location.hostname === 'localhost' ? 'http://localhost:4000' : '');

export const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_ANON_KEY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  provider: string;
  avatarUrl?: string;
}

export interface AuthResult {
  user: AuthUser;
  token: string;
  backend: 'supabase' | 'rkmdb-smtp';
  smtpMode?: string;
}

const TOKEN_KEY = 'rkmdb_auth_token';
const USER_KEY = 'rkmdb_auth_user';

export function getSavedSession(): { user: AuthUser; token: string } | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    if (!token || !rawUser) return null;
    return { token, user: JSON.parse(rawUser) as AuthUser };
  } catch {
    return null;
  }
}

export function saveSession(user: AuthUser, token: string) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event('rkmdb-auth-change'));
}

export async function syncSupabaseSession(): Promise<{ user: AuthUser; token: string } | null> {
  if (!supabase) return getSavedSession();
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session?.user) return getSavedSession();
  const u = session.user;
  const authUser: AuthUser = {
    id: u.id,
    email: u.email || 'user@rkmdb.dev',
    name:
      (u.user_metadata?.full_name as string) ||
      (u.user_metadata?.user_name as string) ||
      u.email?.split('@')[0] ||
      'Builder',
    provider: (u.app_metadata?.provider as string) || 'supabase',
    avatarUrl: u.user_metadata?.avatar_url as string | undefined,
  };
  saveSession(authUser, session.access_token);
  return { user: authUser, token: session.access_token };
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  if (supabase) {
    void supabase.auth.signOut();
  }
  window.dispatchEvent(new Event('rkmdb-auth-change'));
}

export async function signUpWithEmail(
  name: string,
  email: string,
  password: string
): Promise<AuthResult> {
  if (supabase) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Check your email to confirm your account.');
    const user: AuthUser = {
      id: data.user.id,
      email: data.user.email || email,
      name: name || email.split('@')[0],
      provider: 'supabase',
    };
    const token = data.session?.access_token || 'supabase-pending-confirm';
    if (data.session) saveSession(user, token);
    return { user, token, backend: 'supabase' };
  }

  const resp = await fetch(`${API_BASE}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  const json = (await resp.json()) as {
    user?: AuthUser;
    token?: string;
    error?: string;
    smtpDelivery?: { mode: string };
  };
  if (!resp.ok || !json.user || !json.token) {
    throw new Error(json.error || 'Failed to sign up.');
  }
  saveSession(json.user, json.token);
  return {
    user: json.user,
    token: json.token,
    backend: 'rkmdb-smtp',
    smtpMode: json.smtpDelivery?.mode,
  };
}

export async function loginWithEmail(email: string, password: string): Promise<AuthResult> {
  if (supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    const user: AuthUser = {
      id: data.user.id,
      email: data.user.email || email,
      name: (data.user.user_metadata?.full_name as string) || email.split('@')[0],
      provider: 'supabase',
    };
    saveSession(user, data.session.access_token);
    return { user, token: data.session.access_token, backend: 'supabase' };
  }

  const resp = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const json = (await resp.json()) as { user?: AuthUser; token?: string; error?: string };
  if (!resp.ok || !json.user || !json.token) {
    throw new Error(json.error || 'Invalid credentials.');
  }
  saveSession(json.user, json.token);
  return { user: json.user, token: json.token, backend: 'rkmdb-smtp' };
}

export async function sendSmtpOtp(
  email: string
): Promise<{ message: string; smtpMode: string; devPreviewCode?: string }> {
  if (supabase) {
    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) throw new Error(error.message);
    return { message: 'OTP / Magic Link sent via Supabase SMTP.', smtpMode: 'supabase-smtp' };
  }

  const resp = await fetch(`${API_BASE}/api/auth/otp/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const json = (await resp.json()) as {
    message?: string;
    smtpMode?: string;
    devPreviewCode?: string;
    error?: string;
  };
  if (!resp.ok) throw new Error(json.error || 'Failed to send verification code.');
  return {
    message: json.message || 'Verification code sent.',
    smtpMode: json.smtpMode || 'local-capture',
    devPreviewCode: json.devPreviewCode,
  };
}

export async function verifySmtpOtp(email: string, code: string): Promise<AuthResult> {
  if (supabase) {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: 'email',
    });
    if (error) throw new Error(error.message);
    if (!data.user || !data.session) throw new Error('Invalid or expired OTP.');
    const user: AuthUser = {
      id: data.user.id,
      email: data.user.email || email,
      name: email.split('@')[0],
      provider: 'supabase-otp',
    };
    saveSession(user, data.session.access_token);
    return { user, token: data.session.access_token, backend: 'supabase' };
  }

  const resp = await fetch(`${API_BASE}/api/auth/otp/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code }),
  });
  const json = (await resp.json()) as { user?: AuthUser; token?: string; error?: string };
  if (!resp.ok || !json.user || !json.token) {
    throw new Error(json.error || 'Invalid verification code.');
  }
  saveSession(json.user, json.token);
  return { user: json.user, token: json.token, backend: 'rkmdb-smtp' };
}

export async function loginWithGitHub(): Promise<void> {
  if (supabase) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    if (error) throw new Error(error.message);
    return;
  }

  // Check if backend GitHub OAuth is configured before redirecting
  const healthResp = await fetch(`${API_BASE}/api/health`);
  const health = (await healthResp.json()) as { githubOAuthConfigured?: boolean };
  if (!health.githubOAuthConfigured) {
    throw new Error(
      'GitHub OAuth requires GITHUB_CLIENT_ID & GITHUB_CLIENT_SECRET on the server (or VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY with GitHub enabled in Supabase).'
    );
  }
  window.location.href = `${API_BASE}/api/auth/github`;
}

export async function fetchAuthHealth(): Promise<{
  backend: 'supabase' | 'rkmdb-smtp';
  smtpMode: string;
  githubOAuthConfigured: boolean;
}> {
  if (supabase) {
    return {
      backend: 'supabase',
      smtpMode: 'supabase-smtp',
      githubOAuthConfigured: true,
    };
  }
  try {
    const resp = await fetch(`${API_BASE}/api/health`);
    const data = (await resp.json()) as {
      smtpMode?: string;
      githubOAuthConfigured?: boolean;
    };
    return {
      backend: 'rkmdb-smtp',
      smtpMode: data.smtpMode || 'local-capture',
      githubOAuthConfigured: Boolean(data.githubOAuthConfigured),
    };
  } catch {
    return {
      backend: 'rkmdb-smtp',
      smtpMode: 'offline',
      githubOAuthConfigured: false,
    };
  }
}
