import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app.js';

const VALID_FRAME =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';

describe('FILMBOOTH API & OWASP Security Suite', () => {
  let tmpDir: string;
  let app: ReturnType<typeof createApp>;

  beforeAll(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'filmbooth-test-'));
    app = createApp({ dataDir: tmpDir, enableRateLimit: false });
  });

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('sets strict security headers (OWASP A05)', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
    expect(res.headers['content-security-policy']).toContain("frame-ancestors 'none'");
  });

  it('completes full 2-city split-frame lifecycle', async () => {
    const createRes = await request(app)
      .post('/api/sessions')
      .send({
        cityA: 'San Francisco',
        songId: 'la-vie-en-rose',
        paper: 'classic',
        filterA: 'bw-classic',
        framesA: [VALID_FRAME, VALID_FRAME, VALID_FRAME, VALID_FRAME],
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.id).toMatch(/^[A-Za-z0-9_-]{8,24}$/);
    expect(createRes.body.status).toBe('waiting_for_friend');

    const id = createRes.body.id as string;

    const patchRes = await request(app)
      .patch(`/api/sessions/${id}/paper`)
      .send({ paper: 'starry' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.paper).toBe('starry');

    const completeRes = await request(app)
      .post(`/api/sessions/${id}/complete`)
      .send({
        cityB: 'Tokyo',
        filterB: 'bw-high',
        framesB: [VALID_FRAME, VALID_FRAME, VALID_FRAME, VALID_FRAME],
      });

    expect(completeRes.status).toBe(200);
    expect(completeRes.body.status).toBe('completed');
    expect(completeRes.body.cityB).toBe('Tokyo');

    // Prevent overwriting a completed strip (OWASP A01)
    const tamperRes = await request(app)
      .post(`/api/sessions/${id}/complete`)
      .send({
        cityB: 'Paris',
        filterB: 'bw-classic',
        framesB: [VALID_FRAME, VALID_FRAME, VALID_FRAME, VALID_FRAME],
      });
    expect(tamperRes.status).toBe(409);
  });

  it('sanitizes XSS payloads in city names (OWASP A03)', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .send({
        cityA: '<script>alert(1)</script>Paris',
        songId: 'clair-de-lune',
        paper: 'roses',
        filterA: 'bw-silver',
        framesA: [VALID_FRAME, VALID_FRAME, VALID_FRAME, VALID_FRAME],
      });

    expect(res.status).toBe(201);
    expect(res.body.cityA).not.toContain('<');
    expect(res.body.cityA).not.toContain('>');
    expect(res.body.cityA).toBe('scriptalert(1)/scriptParis');
  });

  it('rejects SVG/script data URLs in frame payloads (OWASP A03)', async () => {
    const svgXss = 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+';
    const res = await request(app)
      .post('/api/sessions')
      .send({
        cityA: 'London',
        songId: 'la-vie-en-rose',
        paper: 'classic',
        filterA: 'bw-classic',
        framesA: [svgXss, VALID_FRAME, VALID_FRAME, VALID_FRAME],
      });

    expect(res.status).toBe(400);
  });

  it('blocks path traversal attempts in session ID (OWASP A01)', async () => {
    const res = await request(app).get('/api/sessions/..%2F..%2Fpackage');
    expect(res.status).toBe(400);
  });

  it('handles malformed JSON without leaking stack traces (OWASP A05)', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Malformed JSON payload');
    expect(JSON.stringify(res.body)).not.toContain('SyntaxError');
  });
});
