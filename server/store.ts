import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { StripSession } from '../shared/types.js';
import { SESSION_ID_REGEX } from './validation.js';

const DEFAULT_DATA_DIR = path.resolve(process.cwd(), 'data', 'sessions');

export class SessionStore {
  private readonly dataDir: string;
  private readonly cache = new Map<string, StripSession>();

  constructor(dataDir: string = DEFAULT_DATA_DIR) {
    this.dataDir = path.resolve(dataDir);
    fs.mkdirSync(this.dataDir, { recursive: true });
  }

  private getSessionPath(id: string): string {
    if (!SESSION_ID_REGEX.test(id)) {
      throw new Error('Invalid session identifier');
    }
    const resolved = path.resolve(this.dataDir, `${id}.json`);
    if (!resolved.startsWith(this.dataDir + path.sep)) {
      throw new Error('Path traversal attempt blocked');
    }
    return resolved;
  }

  generateId(): string {
    return crypto.randomBytes(9).toString('base64url');
  }

  create(session: StripSession): StripSession {
    const filePath = this.getSessionPath(session.id);
    this.cache.set(session.id, session);
    fs.writeFileSync(filePath, JSON.stringify(session), { encoding: 'utf8', mode: 0o600 });
    return session;
  }

  get(id: string): StripSession | null {
    if (!SESSION_ID_REGEX.test(id)) {
      return null;
    }
    const cached = this.cache.get(id);
    if (cached) {
      return cached;
    }
    try {
      const filePath = this.getSessionPath(id);
      if (!fs.existsSync(filePath)) {
        return null;
      }
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw) as StripSession;
      this.cache.set(id, parsed);
      return parsed;
    } catch {
      return null;
    }
  }

  update(session: StripSession): StripSession {
    const filePath = this.getSessionPath(session.id);
    this.cache.set(session.id, session);
    fs.writeFileSync(filePath, JSON.stringify(session), { encoding: 'utf8', mode: 0o600 });
    return session;
  }
}
