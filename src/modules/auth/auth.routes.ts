import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { loginSchema } from './auth.schemas.js';
import { authService } from './auth.service.js';
import { authenticate } from '../../shared/hooks/authenticate.js';

export async function authRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  // POST /api/v1/auth/login
  app.post('/login', {
    schema: {
      body: loginSchema,
    },
  }, async (request, reply) => {
    const admin = await authService.login(request.body);
    const token = await reply.jwtSign({ sub: admin.id, email: admin.email });

    reply.setCookie('reposcool_token', token, {
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      sameSite: 'lax',
    });

    return {
      message: 'Inicio de sesión exitoso',
      admin,
      token,
    };
  });

  // POST /api/v1/auth/logout
  app.post('/logout', async (request, reply) => {
    reply.clearCookie('reposcool_token', { path: '/' });
    return { message: 'Sesión cerrada exitosamente' };
  });

  // GET /api/v1/auth/me
  app.get('/me', {
    onRequest: [authenticate],
  }, async (request) => {
    const payload = request.user as { sub: string; email: string };
    const admin = await authService.getAdminById(payload.sub);
    return { admin };
  });
}
