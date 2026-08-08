import ogs from 'open-graph-scraper';
import { FetchMetadataInput } from './metadata.schemas.js';

export class MetadataService {
  async fetchMetadata(input: FetchMetadataInput) {
    try {
      const options = { url: input.url, timeout: 5000 };
      const { result } = await ogs(options);

      const title = result.ogTitle || result.twitterTitle || '';
      const description = result.ogDescription || result.twitterDescription || '';
      const imageUrl = result.ogImage?.[0]?.url || result.twitterImage?.[0]?.url || undefined;
      const author = result.ogSiteName || result.twitterSite || result.author || '';

      return {
        url: input.url,
        title,
        description,
        imageUrl,
        author,
      };
    } catch (error) {
      console.warn(`[MetadataService] No se pudo extraer metadatos de ${input.url}:`, error);
      return {
        url: input.url,
        title: '',
        description: '',
        imageUrl: undefined,
        author: '',
      };
    }
  }
}

export const metadataService = new MetadataService();
