import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { URL } from 'node:url';
import { MemoryStorageEngine } from '../storage/engine.js';
import { RKMStore } from '../memory/store.js';
import { RecallPlanner } from '../recall/planner.js';
import { SmtpMailerService } from './smtp.js';
import { createLocalMcpBackend, handleMcpJsonRpc, type JsonRpcRequest } from '../mcp/handler.js';

const PORT = Number(process.env.PORT || 4000);
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const JWT_SECRET = process.env.JWT_SECRET || 'rkmdb-dev-secret-change-in-production';
const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID || '';
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET || '';

interface StoredUser {
  id: string;
  email: string;
  name: string;
  provider: 'email' | 'github' | 'otp';
  passwordHash?: string;
  avatarUrl?: string;
  createdAt: string;
}

interface OtpRecord {
  code: string;
  expiresAt: number;
}

const engine = new MemoryStorageEngine();
const store = new RKMStore(engine);
const planner = new RecallPlanner(store);
const mailer = new SmtpMailerService();
const mcpBackend = createLocalMcpBackend(store, planner);

// Seed demo data for HTTP /api/recall
async function seedDefaultMemory() {
  const ev1 = await store.appendEpisodicEvent(
    'org_alpha',
    'session_dev_01',
    'user',
    'Our initial approved project budget is strictly capped at $40,000.'
  );
  await store.assertFact('org_alpha', 'Project', 'budget', '$40,000', ev1.id, 0.98, '2026-10-15T10:00:00Z');
  const ev2 = await store.appendEpisodicEvent(
    'org_alpha',
    'session_dev_01',
    'user',
    'Project deadline is locked for December 15th, 2026.'
  );
  await store.assertFact('org_alpha', 'Project', 'deadline', 'December 15th, 2026', ev2.id, 0.99, '2026-11-02T14:30:00Z');
  const ev3 = await store.appendEpisodicEvent(
    'org_alpha',
    'session_dev_01',
    'user',
    'Executive leadership approved an increased project budget to $50,000.'
  );
  await store.assertFact('org_alpha', 'Project', 'budget', '$50,000', ev3.id, 0.99, '2026-11-10T09:15:00Z');
}

void seedDefaultMemory();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  return derived.length === keyBuf.length && crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 86400 * 7 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Record<string, unknown>;
  if (typeof decoded.exp === 'number' && decoded.exp < Math.floor(Date.now() / 1000)) {
    return null;
  }
  return decoded;
}

function sendJson(res: http.ServerResponse, status: number, data: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(data));
}

async function readBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw) as Record<string, unknown>);
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeUser(u: StoredUser) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    provider: u.provider,
    avatarUrl: u.avatarUrl,
    createdAt: u.createdAt,
  };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    return res.end();
  }

  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = reqUrl.pathname;

  try {
    // 1. Health & Capabilities
    if (req.method === 'GET' && pathname === '/api/health') {
      const watermark = await engine.getSequenceWatermark();
      return sendJson(res, 200, {
        status: 'healthy',
        service: 'rkmdb-api-and-auth',
        watermarkLsn: watermark,
        smtpMode: mailer.isLiveSmtpConfigured() ? 'live-smtp' : 'local-capture',
        githubOAuthConfigured: Boolean(GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET),
        timestamp: new Date().toISOString(),
      });
    }

    // 2. Email + Password Sign Up (with SMTP Welcome Email)
    if (req.method === 'POST' && pathname === '/api/auth/signup') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const name = String(body.name || email.split('@')[0] || 'Builder').trim();

      if (!email || !email.includes('@')) {
        return sendJson(res, 400, { error: 'Valid email is required.' });
      }
      if (password.length < 6) {
        return sendJson(res, 400, { error: 'Password must be at least 6 characters.' });
      }

      const existing = await engine.get(`auth/user/${email}`);
      if (existing) {
        return sendJson(res, 409, { error: 'An account with this email already exists.' });
      }

      const user: StoredUser = {
        id: `usr_${crypto.randomBytes(6).toString('hex')}`,
        email,
        name,
        provider: 'email',
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };

      await engine.put(`auth/user/${email}`, JSON.stringify(user));
      const emailRecord = await mailer.sendWelcomeEmail(email, name);
      const token = signToken({ sub: user.id, email: user.email, name: user.name, provider: 'email' });

      return sendJson(res, 201, {
        user: sanitizeUser(user),
        token,
        smtpDelivery: { mode: emailRecord.mode, messageId: emailRecord.id },
      });
    }

    // 3. Email + Password Login
    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      const raw = await engine.get(`auth/user/${email}`);
      if (!raw) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }

      const user = JSON.parse(raw) as StoredUser;
      if (!user.passwordHash || !verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }

      const token = signToken({ sub: user.id, email: user.email, name: user.name, provider: user.provider });
      return sendJson(res, 200, { user: sanitizeUser(user), token });
    }

    // 4. Send 6-digit OTP via SMTP
    if (req.method === 'POST' && pathname === '/api/auth/otp/send') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return sendJson(res, 400, { error: 'Valid email is required.' });
      }

      const code = String(crypto.randomInt(100000, 999999));
      const record: OtpRecord = {
        code,
        expiresAt: Date.now() + 10 * 60 * 1000,
      };
      await engine.put(`auth/otp/${email}`, JSON.stringify(record));
      const sent = await mailer.sendOtpEmail(email, code);

      return sendJson(res, 200, {
        message: 'Verification code sent via SMTP.',
        smtpMode: sent.mode,
        messageId: sent.id,
        // Expose devPreviewCode ONLY when running in local-capture mode without external SMTP credentials
        ...(sent.mode === 'local-capture' ? { devPreviewCode: code } : {}),
      });
    }

    // 5. Verify 6-digit OTP
    if (req.method === 'POST' && pathname === '/api/auth/otp/verify') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const code = String(body.code || '').trim();

      const rawOtp = await engine.get(`auth/otp/${email}`);
      if (!rawOtp) {
        return sendJson(res, 400, { error: 'No active verification code found for this email.' });
      }
      const otpRecord = JSON.parse(rawOtp) as OtpRecord;
      if (Date.now() > otpRecord.expiresAt) {
        await engine.delete(`auth/otp/${email}`);
        return sendJson(res, 400, { error: 'Verification code expired. Request a new one.' });
      }
      if (otpRecord.code !== code) {
        return sendJson(res, 401, { error: 'Invalid verification code.' });
      }

      await engine.delete(`auth/otp/${email}`);

      let user: StoredUser;
      const rawUser = await engine.get(`auth/user/${email}`);
      if (rawUser) {
        user = JSON.parse(rawUser) as StoredUser;
      } else {
        user = {
          id: `usr_${crypto.randomBytes(6).toString('hex')}`,
          email,
          name: email.split('@')[0],
          provider: 'otp',
          createdAt: new Date().toISOString(),
        };
        await engine.put(`auth/user/${email}`, JSON.stringify(user));
      }

      const token = signToken({ sub: user.id, email: user.email, name: user.name, provider: 'otp' });
      return sendJson(res, 200, { user: sanitizeUser(user), token });
    }

    // 6. Inspect local SMTP capture outbox (helpful for local testing without external SMTP)
    if (req.method === 'GET' && pathname === '/api/auth/smtp-outbox') {
      return sendJson(res, 200, {
        mode: mailer.isLiveSmtpConfigured() ? 'live-smtp' : 'local-capture',
        emails: mailer.getRecentEmails(),
      });
    }

    // 7. GitHub OAuth Redirect
    if (req.method === 'GET' && pathname === '/api/auth/github') {
      if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
        return sendJson(res, 501, {
          error: 'GitHub OAuth requires GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET environment variables (or Supabase GitHub provider).',
        });
      }
      const redirectUri = `${reqUrl.origin}/api/auth/github/callback`;
      const ghUrl = `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(
        GITHUB_CLIENT_ID
      )}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=user:email`;
      res.writeHead(302, { Location: ghUrl });
      return res.end();
    }

    // 8. GitHub OAuth Callback
    if (req.method === 'GET' && pathname === '/api/auth/github/callback') {
      const code = reqUrl.searchParams.get('code');
      if (!code || !GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
        return sendJson(res, 400, { error: 'Missing OAuth code or GitHub credentials.' });
      }

      const tokenResp = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: GITHUB_CLIENT_ID,
          client_secret: GITHUB_CLIENT_SECRET,
          code,
        }),
      });
      const tokenJson = (await tokenResp.json()) as { access_token?: string };
      if (!tokenJson.access_token) {
        return sendJson(res, 401, { error: 'Failed to exchange GitHub OAuth code.' });
      }

      const userResp = await fetch('https://api.github.com/user', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}`, 'User-Agent': 'RKMdb-Auth' },
      });
      const ghUser = (await userResp.json()) as {
        id: number;
        login: string;
        name?: string;
        email?: string;
        avatar_url?: string;
      };

      const email = (ghUser.email || `${ghUser.login}@users.noreply.github.com`).toLowerCase();
      const user: StoredUser = {
        id: `gh_${ghUser.id}`,
        email,
        name: ghUser.name || ghUser.login,
        provider: 'github',
        avatarUrl: ghUser.avatar_url,
        createdAt: new Date().toISOString(),
      };
      await engine.put(`auth/user/${email}`, JSON.stringify(user));
      const jwt = signToken({ sub: user.id, email: user.email, name: user.name, provider: 'github' });

      res.writeHead(302, { Location: `${FRONTEND_URL}/login?token=${encodeURIComponent(jwt)}` });
      return res.end();
    }

    // 9. Current User
    if (req.method === 'GET' && pathname === '/api/auth/me') {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.replace(/^Bearer\s+/i, '');
      const claims = verifyToken(token);
      if (!claims) {
        return sendJson(res, 401, { error: 'Unauthorized' });
      }
      return sendJson(res, 200, { user: claims });
    }

    // 10. Live RKMdb HTTP RECALL & Ingest API
    if (req.method === 'POST' && pathname === '/api/memory/ingest') {
      const body = await readBody(req);
      const tenantId = String(body.tenantId || 'org_alpha');
      const sessionId = String(body.sessionId || 'session_dev_01');
      const speaker = (String(body.speaker || 'user') as 'user' | 'agent' | 'system' | 'tool');
      const content = String(body.content || '').trim();
      if (!content) {
        return sendJson(res, 400, { error: 'content is required.' });
      }

      const event = await store.appendEpisodicEvent(tenantId, sessionId, speaker, content);
      let fact = null;
      if (body.subject && body.predicate && body.object) {
        fact = await store.assertFact(
          tenantId,
          String(body.subject),
          String(body.predicate),
          String(body.object),
          event.id,
          Number(body.confidence || 0.98)
        );
      }
      return sendJson(res, 201, { event, fact });
    }

    if (req.method === 'POST' && pathname === '/api/recall') {
      const body = await readBody(req);
      const tenantId = String(body.tenantId || 'org_alpha');
      const sessionId = String(body.sessionId || 'session_dev_01');
      const query = String(body.query || "What is the user's budget and project deadline?");
      const tokenBudget = Number(body.tokenBudget || 1500);
      const result = await planner.recall(tenantId, sessionId, query, tokenBudget);
      return sendJson(res, 200, result);
    }

    if (req.method === 'GET' && pathname === '/api/facts/history') {
      const tenantId = String(reqUrl.searchParams.get('tenantId') || 'org_alpha');
      const subject = String(reqUrl.searchParams.get('subject') || 'Project');
      const predicate = String(reqUrl.searchParams.get('predicate') || 'budget');
      const history = await store.getFactHistory(tenantId, subject, predicate);
      return sendJson(res, 200, { history });
    }

    if (req.method === 'POST' && pathname === '/api/working') {
      const body = await readBody(req);
      const tenantId = String(body.tenantId || 'org_alpha');
      const sessionId = String(body.sessionId || 'session_dev_01');
      const key = String(body.key || '');
      const value = String(body.value || '');
      if (!key) return sendJson(res, 400, { error: 'key is required.' });
      await store.setWorkingMemory(tenantId, sessionId, key, value);
      return sendJson(res, 200, { status: 'ok', key, value });
    }

    // 10b. Cloud Remote MCP JSON-RPC Endpoint (https://rkm-db.onrender.com/mcp)
    if (req.method === 'POST' && pathname === '/mcp') {
      const body = (await readBody(req)) as unknown as JsonRpcRequest;
      const tenantId = String(req.headers['x-rkmdb-tenant'] || 'org_alpha');
      const sessionId = String(req.headers['x-rkmdb-session'] || 'session_dev_01');
      const rpcResp = await handleMcpJsonRpc(body, mcpBackend, { tenantId, sessionId });
      if (!rpcResp) {
        res.writeHead(204);
        return res.end();
      }
      return sendJson(res, 200, rpcResp);
    }

    // 11. Serve built static frontend in production (Render single-service deployment)
    const distDir = path.resolve(process.cwd(), 'web/dist');
    if (fs.existsSync(distDir) && req.method === 'GET' && !pathname.startsWith('/api/')) {
      const safePath = pathname === '/' ? '/index.html' : pathname;
      let filePath = path.join(distDir, safePath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, 'index.html'); // SPA fallback
      }
      const ext = path.extname(filePath);
      const mimeTypes: Record<string, string> = {
        '.html': 'text/html',
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.svg': 'image/svg+xml',
        '.json': 'application/json',
      };
      res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
      return fs.createReadStream(filePath).pipe(res);
    }

    return sendJson(res, 404, { error: 'Route not found' });
  } catch (err) {
    return sendJson(res, 500, { error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

server.listen(PORT, () => {
  console.log(`RKMdb API & SMTP Auth Server running on http://localhost:${PORT}`);
});
