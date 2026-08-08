import { z } from 'zod';

export const fetchMetadataSchema = z.object({
  url: z.string().url('Debe ser una URL válida'),
});

export type FetchMetadataInput = z.infer<typeof fetchMetadataSchema>;
