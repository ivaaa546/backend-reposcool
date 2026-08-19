import { z } from 'zod';

export const createPostSchema = z.object({
  title: z.string().min(3, 'El título debe tener al menos 3 caracteres'),
  description: z.string().min(5, 'La descripción debe tener al menos 5 caracteres'),
  url: z.string().url('Debe proporcionar una URL válida del proyecto'),
  sourceUrl: z.string().url('Debe proporcionar una URL válida de la fuente').optional().nullable().or(z.literal('')),
  author: z.string().min(2, 'Debe especificar el autor u origen'),
  language: z.string().default('es'),
  imageOption: z.enum(['custom', 'generic', 'none']).default('none'),
  imageUrl: z.string().url().optional().nullable(),
  status: z.enum(['active', 'archived']).default('active'),
  categoryIds: z.array(z.string().uuid()).min(1, 'Debe seleccionar al menos una categoría'),
  tagIds: z.array(z.string().uuid()).optional().default([]),
});

export const updatePostSchema = createPostSchema.partial();

export const filterPostsQuerySchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  tag: z.string().optional(),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 10)),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type FilterPostsQuery = z.infer<typeof filterPostsQuerySchema>;
