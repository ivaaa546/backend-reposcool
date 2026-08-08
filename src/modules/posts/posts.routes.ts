import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { postsService } from './posts.service.js';
import { filterPostsQuerySchema } from './posts.schemas.js';
import { z } from 'zod';

export async function postsRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  // GET /api/v1/posts
  app.get('/posts', {
    schema: {
      querystring: filterPostsQuerySchema,
    },
  }, async (request) => {
    return await postsService.getPublicPosts(request.query);
  });

  // GET /api/v1/posts/:slug
  app.get('/posts/:slug', {
    schema: {
      params: z.object({ slug: z.string() }),
    },
  }, async (request) => {
    const post = await postsService.getPublicPostBySlug(request.params.slug);
    return { post };
  });
}
