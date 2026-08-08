import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { postsService } from './posts.service.js';
import { createPostSchema, updatePostSchema, filterPostsQuerySchema } from './posts.schemas.js';
import { authenticate } from '../../shared/hooks/authenticate.js';
import { z } from 'zod';

export async function postsAdminRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  // Todas las rutas acá requieren autenticación
  app.addHook('onRequest', authenticate);

  // GET /api/v1/admin/posts
  app.get('/admin/posts', {
    schema: { querystring: filterPostsQuerySchema },
  }, async (request) => {
    return await postsService.getAdminPosts(request.query);
  });

  // POST /api/v1/admin/posts
  app.post('/admin/posts', {
    schema: { body: createPostSchema },
  }, async (request, reply) => {
    const post = await postsService.createPost(request.body);
    return reply.status(201).send({ post });
  });

  // PUT /api/v1/admin/posts/:id
  app.put('/admin/posts/:id', {
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: updatePostSchema,
    },
  }, async (request) => {
    const post = await postsService.updatePost(request.params.id, request.body);
    return { post };
  });

  // PATCH /api/v1/admin/posts/:id/archive
  app.patch('/admin/posts/:id/archive', {
    schema: { params: z.object({ id: z.string().uuid() }) },
  }, async (request) => {
    const post = await postsService.toggleArchive(request.params.id);
    return { post };
  });

  // DELETE /api/v1/admin/posts/:id
  app.delete('/admin/posts/:id', {
    schema: { params: z.object({ id: z.string().uuid() }) },
  }, async (request) => {
    await postsService.deletePost(request.params.id);
    return { message: 'Publicación eliminada correctamente' };
  });
}
