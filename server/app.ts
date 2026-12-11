import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import { SessionStore } from './store.js';
import {
  CompleteSessionSchema,
  CreateSessionSchema,
  SESSION_ID_REGEX,
  UpdatePaperSchema,
} from './validation.js';
import type { StripSession } from '../shared/types.js';

export interface AppOptions {
  dataDir?: string;
  enableRateLimit?: boolean;
  distDir?: string;
}

export function createApp(options: AppOptions = {}) {
  const app = express();
  const store = new SessionStore(options.dataDir);
  const enableRateLimit = options.enableRateLimit ?? process.env.NODE_ENV !== 'test';

  app.disable('x-powered-by');

  // Security headers (OWASP A05)
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
          mediaSrc: ["'self'", 'mediastream:', 'blob:'],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
      frameguard: { action: 'deny' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );

  app.use(express.json({ limit: '1.8mb' }));

  if (enableRateLimit) {
    app.use(
      '/api/',
      rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 120,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Too many requests, please try again shortly.' },
      })
    );
  }

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'filmbooth' });
  });

  app.post('/api/sessions', (req, res) => {
    const parsed = CreateSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid session payload',
        details: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const id = store.generateId();
    const session: StripSession = {
      id,
      cityA: parsed.data.cityA,
      cityB: null,
      songId: parsed.data.songId,
      paper: parsed.data.paper,
      filterA: parsed.data.filterA,
      filterB: null,
      framesA: parsed.data.framesA,
      framesB: [],
      status: 'waiting_for_friend',
      createdAt: new Date().toISOString(),
      completedAt: null,
    };

    store.create(session);
    res.status(201).json(session);
  });

  app.get('/api/sessions/:id', (req, res) => {
    const { id } = req.params;
    if (!SESSION_ID_REGEX.test(id)) {
      res.status(400).json({ error: 'Invalid session ID format' });
      return;
    }

    const session = store.get(id);
    if (!session) {
      res.status(404).json({ error: 'Strip session not found' });
      return;
    }

    res.json(session);
  });

  app.post('/api/sessions/:id/complete', (req, res) => {
    const { id } = req.params;
    if (!SESSION_ID_REGEX.test(id)) {
      res.status(400).json({ error: 'Invalid session ID format' });
      return;
    }

    const existing = store.get(id);
    if (!existing) {
      res.status(404).json({ error: 'Strip session not found' });
      return;
    }

    if (existing.status === 'completed') {
      res.status(409).json({ error: 'This strip session is already completed' });
      return;
    }

    const parsed = CompleteSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid completion payload',
        details: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const updated: StripSession = {
      ...existing,
      cityB: parsed.data.cityB,
      filterB: parsed.data.filterB,
      framesB: parsed.data.framesB,
      status: 'completed',
      completedAt: new Date().toISOString(),
    };

    store.update(updated);
    res.json(updated);
  });

  app.patch('/api/sessions/:id/paper', (req, res) => {
    const { id } = req.params;
    if (!SESSION_ID_REGEX.test(id)) {
      res.status(400).json({ error: 'Invalid session ID format' });
      return;
    }

    const existing = store.get(id);
    if (!existing) {
      res.status(404).json({ error: 'Strip session not found' });
      return;
    }

    const parsed = UpdatePaperSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid paper selection' });
      return;
    }

    const updated: StripSession = {
      ...existing,
      paper: parsed.data.paper,
    };
    store.update(updated);
    res.json(updated);
  });

  // Serve built frontend in production if dist exists
  const distDir = options.distDir ?? path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Centralized error handler (never leak stack traces)
  app.use(
    (
      err: Error & { status?: number; type?: string },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      if (err.type === 'entity.too.large') {
        res.status(413).json({ error: 'Payload too large' });
        return;
      }
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({ error: 'Malformed JSON payload' });
        return;
      }
      res.status(err.status ?? 500).json({ error: 'Internal server error' });
    }
  );

  return app;
}
