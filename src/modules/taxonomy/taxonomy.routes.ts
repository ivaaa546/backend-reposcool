import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { taxonomyService } from './taxonomy.service.js';
import { createTaxonomySchema, updateTaxonomySchema } from './taxonomy.schemas.js';
import { authenticate } from '../../shared/hooks/authenticate.js';
import { z } from 'zod';

export async function taxonomyRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  // --- RUTAS PÚBLICAS ---
  app.get('/categories', async () => {
    return { categories: await taxonomyService.getCategories() };
  });

  app.get('/tags', async () => {
    return { tags: await taxonomyService.getTags() };
  });

  // --- RUTAS ADMIN PROTEGIDAS ---

  // Categorías Admin
  app.post('/admin/categories', {
    onRequest: [authenticate],
    schema: { body: createTaxonomySchema },
  }, async (request, reply) => {
    const category = await taxonomyService.createCategory(request.body);
    return reply.status(201).send({ category });
  });

  app.put('/admin/categories/:id', {
    onRequest: [authenticate],
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: updateTaxonomySchema,
    },
  }, async (request) => {
    const category = await taxonomyService.updateCategory(request.params.id, request.body);
    return { category };
  });

  app.delete('/admin/categories/:id', {
    onRequest: [authenticate],
    schema: { params: z.object({ id: z.string().uuid() }) },
  }, async (request) => {
    await taxonomyService.deleteCategory(request.params.id);
    return { message: 'Categoría eliminada' };
  });

  // Etiquetas Admin
  app.post('/admin/tags', {
    onRequest: [authenticate],
    schema: { body: createTaxonomySchema },
  }, async (request, reply) => {
    const tag = await taxonomyService.createTag(request.body);
    return reply.status(201).send({ tag });
  });

  app.put('/admin/tags/:id', {
    onRequest: [authenticate],
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: updateTaxonomySchema,
    },
  }, async (request) => {
    const tag = await taxonomyService.updateTag(request.params.id, request.body);
    return { tag };
  });

  app.delete('/admin/tags/:id', {
    onRequest: [authenticate],
    schema: { params: z.object({ id: z.string().uuid() }) },
  }, async (request) => {
    await taxonomyService.deleteTag(request.params.id);
    return { message: 'Etiqueta eliminada' };
  });
}
