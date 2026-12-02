import request from 'supertest';
import mongoose from 'mongoose';
import { jest } from '@jest/globals';
import { app } from '../app.js';
import { User } from '../modules/users/user.model.js';
import { signAccessToken } from '../utils/tokens.js';
import { swaggerSpec } from '../config/swagger.js';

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

  test('OpenAPI contains the implemented frontend auth and user endpoints', () => {
    expect(swaggerSpec.paths['/auth/login']?.post).toBeDefined();
    expect(swaggerSpec.paths['/auth/refresh']?.post?.parameters?.[0]?.name).toBe('X-CSRF-Token');
    expect(swaggerSpec.paths['/auth/me']?.get).toBeDefined();
    expect(swaggerSpec.paths['/users']?.get?.parameters?.map((parameter) => parameter.name))
      .toEqual(expect.arrayContaining(['page', 'limit']));
    expect(swaggerSpec.paths['/users']?.post).toBeDefined();
    expect(swaggerSpec.paths['/departments']?.get).toBeDefined();
    expect(swaggerSpec.paths['/attendance/sessions']?.post).toBeDefined();
    expect(swaggerSpec.paths['/exams/{id}/publish']?.patch).toBeDefined();
    expect(swaggerSpec.paths['/results/mine']?.get).toBeDefined();
    expect(swaggerSpec.paths['/fee-structures']?.post).toBeDefined();
    expect(swaggerSpec.paths['/invoices/{invoiceId}/payments']?.post).toBeDefined();
    expect(swaggerSpec.paths['/payments/{invoiceId}/{paymentId}/verify']?.patch).toBeDefined();
    expect(swaggerSpec.paths['/admissions/applications']?.post).toBeDefined();
    expect(swaggerSpec.paths['/admissions/applications/{id}/review']?.patch).toBeDefined();
    expect(swaggerSpec.paths['/employees/me']?.get).toBeDefined();
    expect(swaggerSpec.paths['/leave-requests/{id}/review']?.patch).toBeDefined();
    expect(swaggerSpec.paths['/management/overview']?.get).toBeDefined();
    expect(swaggerSpec.paths['/management/department-performance']?.get).toBeDefined();
    expect(swaggerSpec.paths['/campus/library/items']?.get).toBeDefined();
    expect(swaggerSpec.paths['/campus/library/items/{id}/loans']?.post).toBeDefined();
    expect(swaggerSpec.paths['/campus/transport/routes/{id}/assign']?.post).toBeDefined();
    expect(swaggerSpec.paths['/campus/inventory/items/{id}/movements']?.post).toBeDefined();
    expect(swaggerSpec.paths['/campus/complaints/{id}/review']?.patch).toBeDefined();
    expect(swaggerSpec.paths['/campus/events/{id}/register']?.post).toBeDefined();
    expect(swaggerSpec.paths['/campus/announcements/{id}/publish']?.patch).toBeDefined();
    expect(swaggerSpec.paths['/notifications']?.get).toBeDefined();
    expect(swaggerSpec.paths['/notifications']?.post?.requestBody).toBeDefined();
    expect(swaggerSpec.paths['/notifications/unread-count']?.get).toBeDefined();
    expect(swaggerSpec.paths['/notifications/read-all']?.patch).toBeDefined();
    expect(swaggerSpec.paths['/notifications/{id}']?.patch).toBeDefined();
    expect(swaggerSpec.paths['/documents']?.get).toBeDefined();
    expect(swaggerSpec.paths['/documents']?.post?.requestBody?.content?.['multipart/form-data'])
      .toBeDefined();
    expect(swaggerSpec.paths['/documents/{id}/download']?.get).toBeDefined();
    expect(swaggerSpec.paths['/audit-logs']?.get).toBeDefined();
    expect(swaggerSpec.paths['/audit-logs/{id}']?.get).toBeDefined();
    expect(swaggerSpec.components.parameters.Page.schema.default).toBe(1);
    expect(swaggerSpec.components.parameters.Limit.schema.maximum).toBe(100);
    expect(swaggerSpec.paths['/campus/library/items']?.get?.parameters).toEqual(
      expect.arrayContaining([
        { $ref: '#/components/parameters/Page' },
        { $ref: '#/components/parameters/Limit' },
      ]),
    );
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
