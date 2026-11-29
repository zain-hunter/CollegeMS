import request from 'supertest';
import mongoose from 'mongoose';
import { jest } from '@jest/globals';
import { app } from '../app.js';
import { User } from '../modules/users/user.model.js';
import { signAccessToken } from '../utils/tokens.js';

describe('API foundation', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  test('GET /api/v1/health reports a valid health response', async () => {
    const response = await request(app).get('/api/v1/health');

    expect([200, 503]).toContain(response.status);
    expect(typeof response.body.success).toBe('boolean');
    expect(response.headers['x-correlation-id']).toBeDefined();
  });

  test('GET /api/v1/missing uses the centralized 404 response', async () => {
    const response = await request(app).get('/api/v1/missing');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: 'Route not found',
      errors: [],
    });
  });

  test('Swagger documentation is available', async () => {
    const response = await request(app).get('/api-docs/');

    expect(response.status).toBe(200);
  });

  test('CORS rejects an origin outside the allowlist', async () => {
    const response = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://untrusted.example');

    expect(response.status).toBe(403);
  });

  test('protected auth endpoint requires a bearer token', async () => {
    const response = await request(app).get('/api/v1/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  test('GET /auth/me never returns the stored password hash', async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const safeUser = {
      _id: userId,
      email: 'user@example.com',
      role: 'student',
      permissions: [],
      status: 'active',
    };
    const findQuery = {
      lean: jest.fn().mockResolvedValue(safeUser),
    };
    jest.spyOn(User, 'findById').mockReturnValue(findQuery);

    const response = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${signAccessToken({ _id: userId, role: 'student' })}`);

    expect(response.status).toBe(200);
    expect(response.body.data.user).toEqual(safeUser);
    expect(response.body.data.user).not.toHaveProperty('passwordHash');
    expect(findQuery).not.toHaveProperty('select');
  });

  test('refresh requires a matching CSRF cookie and header', async () => {
    const response = await request(app).post('/api/v1/auth/refresh');

    expect(response.status).toBe(403);
  });

  test('forgot password validates its email input', async () => {
    const response = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'not-an-email' });

    expect(response.status).toBe(422);
    expect(response.body.success).toBe(false);
  });

  test('login rejects weak or malformed input', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'not-an-email', password: '' });

    expect(response.status).toBe(422);
  });
});
