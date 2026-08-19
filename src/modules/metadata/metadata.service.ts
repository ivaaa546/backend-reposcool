import ogs from 'open-graph-scraper';
import { FetchMetadataInput } from './metadata.schemas.js';

export class MetadataService {
  async fetchMetadata(input: FetchMetadataInput) {
    const isTwitter = /https?:\/\/(www\.)?(twitter|x)\.com\/([^\/]+)\/status\/(\d+)/i.test(input.url);

    // Si es un post de X / Twitter, usamos el endpoint público de extracción completa de tweets sin truncar
    if (isTwitter) {
      try {
        const match = input.url.match(/https?:\/\/(www\.)?(twitter|x)\.com\/([^\/]+)\/status\/(\d+)/i);
        if (match) {
          const username = match[3];
          const statusId = match[4];
          const fxUrl = `https://api.fxtwitter.com/${username}/status/${statusId}`;
          const res = await fetch(fxUrl, { signal: AbortSignal.timeout(5000) });
          if (res.ok) {
            const data: any = await res.json();
            if (data?.tweet) {
              const tweet = data.tweet;
              const fullText = tweet.text || '';
              const imageUrl = tweet.media?.photos?.[0]?.url || tweet.media?.videos?.[0]?.thumbnail_url || undefined;

              return {
                url: input.url,
                sourceUrl: input.url,
                imageUrl,
                originalText: fullText,
              };
            }
          }
        }
      } catch (err) {
        console.warn(`[MetadataService] Error consultando FxTwitter para ${input.url}:`, err);
      }
    }

    try {
      const options = { url: input.url, timeout: 5000 };
      const { result } = await ogs(options);

      const imageUrl = result.ogImage?.[0]?.url || result.twitterImage?.[0]?.url || undefined;
      const originalText = result.ogDescription || result.twitterDescription || result.ogTitle || undefined;

      return {
        url: input.url,
        sourceUrl: input.url,
        imageUrl,
        originalText,
      };
    } catch (error) {
      console.warn(`[MetadataService] No se pudo extraer la imagen o texto de ${input.url}:`, error);
      return {
        url: input.url,
        sourceUrl: input.url,
        imageUrl: undefined,
        originalText: undefined,
      };
    }
  }
}

export const metadataService = new MetadataService();
