import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { fetchMetadataSchema } from './metadata.schemas.js';
import { metadataService } from './metadata.service.js';
import { authenticate } from '../../shared/hooks/authenticate.js';

export async function metadataRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.post('/admin/metadata/fetch', {
    onRequest: [authenticate],
    schema: {
      body: fetchMetadataSchema,
    },
  }, async (request) => {
    return await metadataService.fetchMetadata(request.body);
  });
}
