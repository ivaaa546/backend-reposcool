import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { authenticate } from '../../shared/hooks/authenticate.js';
import { aiService } from './ai.service.js';

export async function aiRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  // Requiere autenticación de administrador
  app.addHook('onRequest', authenticate);

  // POST /api/v1/ai/suggest-category
  app.post(
    '/ai/suggest-category',
    {
      schema: {
        body: z.object({
          description: z.string().min(1, 'La descripción es requerida'),
        }),
        response: {
          200: z.object({
            suggestedCategoryId: z.string().nullable(),
            suggestedCategoryName: z.string().nullable(),
            suggestedNewCategoryName: z.string().nullable(),
            confidence: z.number(),
            reasoning: z.string(),
          }),
        },
      },
    },
    async (request) => {
      return await aiService.suggestCategory(request.body.description);
    }
  );

  // POST /api/v1/ai/paraphrase
  app.post(
    '/ai/paraphrase',
    {
      schema: {
        body: z.object({
          text: z.string().min(1, 'El texto es requerido'),
        }),
        response: {
          200: z.object({
            paraphrasedText: z.string(),
          }),
        },
      },
    },
    async (request) => {
      return await aiService.paraphraseText(request.body.text);
    }
  );
}
