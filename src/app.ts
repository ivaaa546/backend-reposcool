import Fastify from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { env } from './config/env.js';
import corsPlugin from './plugins/cors.js';
import jwtPlugin from './plugins/jwt.js';
import swaggerPlugin from './plugins/swagger.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { taxonomyRoutes } from './modules/taxonomy/taxonomy.routes.js';
import { postsRoutes } from './modules/posts/posts.routes.js';
import { postsAdminRoutes } from './modules/posts/posts.admin.routes.js';
import { metadataRoutes } from './modules/metadata/metadata.routes.js';
import { aiRoutes } from './modules/ai/ai.routes.js';
import { HttpError } from './shared/errors/http-error.js';

const fastify = Fastify({
  logger: {
    level: 'warn', // Solo muestra advertencias y errores (mantiene la terminal limpia)
  },
});

// Configurar Zod Type Provider
fastify.setValidatorCompiler(validatorCompiler);
fastify.setSerializerCompiler(serializerCompiler);

// Registrar plugins
await fastify.register(corsPlugin);
await fastify.register(jwtPlugin);
await fastify.register(swaggerPlugin);

// Health check endpoint
fastify.get('/health', async () => {
  return { status: 'ok', service: 'Reposcool API', environment: env.NODE_ENV };
});

// Registrar rutas con prefijo /api/v1
await fastify.register(async (api) => {
  await api.register(authRoutes, { prefix: '/auth' });
  await api.register(taxonomyRoutes);
  await api.register(postsRoutes);
  await api.register(postsAdminRoutes);
  await api.register(metadataRoutes);
  await api.register(aiRoutes);
}, { prefix: '/api/v1' });

// Manejador global de errores
fastify.setErrorHandler((error: Error & { validation?: unknown }, request, reply) => {
  if (error instanceof HttpError) {
    return reply.status(error.statusCode).send({
      statusCode: error.statusCode,
      error: error.name,
      message: error.message,
    });
  }

  // Errores de validación de Zod / Fastify
  if (error.validation) {
    return reply.status(400).send({
      statusCode: 400,
      error: 'Bad Request',
      message: 'Error de validación en los datos de entrada',
      details: error.validation,
    });
  }

  fastify.log.error(error);

  return reply.status(500).send({
    statusCode: 500,
    error: 'Internal Server Error',
    message: 'Ha ocurrido un error interno en el servidor',
  });
});

// Iniciar servidor
const start = async () => {
  try {
    await fastify.listen({ port: env.PORT, host: '0.0.0.0' });
    console.log(`🚀 Servidor ejecutándose en http://localhost:${env.PORT}`);
    console.log(`📚 Documentación Swagger disponible en http://localhost:${env.PORT}/docs`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
