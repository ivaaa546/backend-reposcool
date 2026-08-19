import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateObject, generateText } from 'ai';
import { z } from 'zod';
import { taxonomyService } from '../taxonomy/taxonomy.service.js';
import { env } from '../../config/env.js';

export interface CategorySuggestionResult {
  suggestedCategoryId: string | null;
  suggestedCategoryName: string | null;
  suggestedNewCategoryName: string | null;
  confidence: number;
  reasoning: string;
}

export class AiService {
  private getGoogleProvider() {
    const apiKey =
      env.GEMINI_API_KEY ||
      env.GOOGLE_GENERATIVE_AI_API_KEY ||
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    if (!apiKey) {
      console.warn('⚠️ No se ha encontrado GEMINI_API_KEY / GOOGLE_GENERATIVE_AI_API_KEY en el entorno.');
    }

    return apiKey ? createGoogleGenerativeAI({ apiKey }) : null;
  }

  /**
   * Clasificador de respaldo basado en palabras clave cuando la API de Gemini está en pausa de cuota (Rate Limit 429).
   */
  private fallbackCategoryMatcher(description: string, categories: { id: string; name: string; slug: string }[]): CategorySuggestionResult {
    const descLower = description.toLowerCase();

    // 1. Coincidencia por nombre completo o palabras clave de las categorías en la BD
    for (const cat of categories) {
      const catLower = cat.name.toLowerCase();
      const catWords = catLower.split(/[\s/&]+/).filter((w) => w.length > 3);

      if (descLower.includes(catLower)) {
        return {
          suggestedCategoryId: cat.id,
          suggestedCategoryName: cat.name,
          suggestedNewCategoryName: null,
          confidence: 0.85,
          reasoning: `Categoría "${cat.name}" seleccionada por coincidencia directa de palabras clave.`,
        };
      }

      for (const word of catWords) {
        if (descLower.includes(word)) {
          return {
            suggestedCategoryId: cat.id,
            suggestedCategoryName: cat.name,
            suggestedNewCategoryName: null,
            confidence: 0.75,
            reasoning: `Categoría "${cat.name}" seleccionada por términos relacionados ("${word}").`,
          };
        }
      }
    }

    // 2. Coincidencia por términos comunes de desarrollo
    const devCategory = categories.find((c) => c.name.toLowerCase().includes('herramientas') || c.name.toLowerCase().includes('developer') || c.name.toLowerCase().includes('desarrollo'));
    if (devCategory && (descLower.includes('rust') || descLower.includes('code') || descLower.includes('open source') || descLower.includes('código abierto') || descLower.includes('api') || descLower.includes('mcp') || descLower.includes('scripting'))) {
      return {
        suggestedCategoryId: devCategory.id,
        suggestedCategoryName: devCategory.name,
        suggestedNewCategoryName: null,
        confidence: 0.8,
        reasoning: `Categoría "${devCategory.name}" seleccionada por términos de software open-source/developer.`,
      };
    }

    // 3. Proponer nuevas categorías según dominio del texto
    if (descLower.includes('video') || descLower.includes('edición') || descLower.includes('multimedia') || descLower.includes('capcut')) {
      return {
        suggestedCategoryId: null,
        suggestedCategoryName: null,
        suggestedNewCategoryName: 'Edición & Multimedia',
        confidence: 0.8,
        reasoning: 'La descripción trata sobre edición de vídeo y multimedia. Se propone crear esta categoría.',
      };
    }

    if (categories.length > 0) {
      return {
        suggestedCategoryId: categories[0].id,
        suggestedCategoryName: categories[0].name,
        suggestedNewCategoryName: null,
        confidence: 0.6,
        reasoning: `Categoría "${categories[0].name}" asignada por defecto durante la pausa de cuota de la API.`,
      };
    }

    return {
      suggestedCategoryId: null,
      suggestedCategoryName: null,
      suggestedNewCategoryName: 'General',
      confidence: 0.5,
      reasoning: 'Propuesta de categoría general.',
    };
  }

  /**
   * Sugiere la categoría más adecuada para una publicación según su descripción.
   */
  async suggestCategory(description: string): Promise<CategorySuggestionResult> {
    if (!description || description.trim().length < 5) {
      return {
        suggestedCategoryId: null,
        suggestedCategoryName: null,
        suggestedNewCategoryName: null,
        confidence: 0,
        reasoning: 'La descripción es demasiado corta para analizar.',
      };
    }

    const categories = await taxonomyService.getCategories();
    const categoriesContext = categories && categories.length > 0
      ? categories.map((c) => `- ID: "${c.id}", Nombre: "${c.name}"`).join('\n')
      : 'No existen categorías aún en la base de datos.';

    const googleProvider = this.getGoogleProvider();
    if (!googleProvider) {
      return this.fallbackCategoryMatcher(description, categories);
    }

    const candidateModels = ['gemini-3.6-flash'];

    for (const modelName of candidateModels) {
      try {
        const result = await generateObject({
          model: googleProvider(modelName),
          maxRetries: 0,
          schema: z.object({
            suggestedCategoryId: z.string().nullable().describe('ID de la categoría existente elegida, o nombre de la categoría'),
            suggestedCategoryName: z.string().nullable().describe('Nombre exacto de la categoría existente elegida, o null'),
            suggestedNewCategoryName: z.string().nullable().describe('Nombre sugerido para una NUEVA categoría si ninguna existente encaja, o null'),
            confidence: z.number().min(0).max(1).describe('Nivel de certidumbre entre 0.0 y 1.0'),
            reasoning: z.string().describe('Breve explicación de la sugerencia'),
          }),
          prompt: `Eres un asistente experto que clasifica herramientas tecnológicas y proyectos según su descripción.

Catálogo de categorías existentes actualmente en el sistema:
${categoriesContext}

Descripción del proyecto:
"${description.trim()}"

Instrucciones:
1. Revisa detenidamente el catálogo de categorías existentes.
2. Si el proyecto encaja en una de las categorías existentes (por ejemplo "Desarrollo Web", "Herramientas Developer", "Inteligencia Artificial", "Recursos de Diseño"), asigna su ID exacto y nombre.
3. Si el proyecto trata sobre una temática distinta que NINGUNA categoría existente cubre adecuadamente, deja suggestedCategoryId en null y propon un nombre corto, limpio y formal en español para una NUEVA categoría en suggestedNewCategoryName (ej. "Robótica", "Ciberseguridad", "Bases de Datos", "Videojuegos").`,
        });

        const rawId = result.object.suggestedCategoryId?.trim();
        const rawName = result.object.suggestedCategoryName?.trim();
        const rawNewName = result.object.suggestedNewCategoryName?.trim();

        // Buscar coincidencia flexible por ID exacto, Nombre exacto (case-insensitive) o Slug
        const matchedCategory = categories.find((c) =>
          (rawId && c.id === rawId) ||
          (rawId && c.name.toLowerCase() === rawId.toLowerCase()) ||
          (rawId && c.slug === rawId) ||
          (rawName && c.name.toLowerCase() === rawName.toLowerCase()) ||
          (rawName && c.slug === rawName.toLowerCase())
        );

        if (matchedCategory) {
          return {
            suggestedCategoryId: matchedCategory.id,
            suggestedCategoryName: matchedCategory.name,
            suggestedNewCategoryName: null,
            confidence: result.object.confidence ?? 0.9,
            reasoning: result.object.reasoning ?? `Categoría "${matchedCategory.name}" seleccionada por la IA.`,
          };
        }

        const newCategoryProposed = rawNewName || (rawName && !categories.some(c => c.name.toLowerCase() === rawName.toLowerCase()) ? rawName : null) || (rawId && !categories.some(c => c.id === rawId) ? rawId : null);

        return {
          suggestedCategoryId: null,
          suggestedCategoryName: null,
          suggestedNewCategoryName: newCategoryProposed || 'General',
          confidence: result.object.confidence ?? 0.7,
          reasoning: result.object.reasoning ?? 'No se encontró una categoría existente afín. Se propone crear una nueva categoría.',
        };
      } catch (err: any) {
        console.warn(`⚠️ Error consultando modelo ${modelName}:`, err?.message || err);
        continue;
      }
    }

    console.warn('⚠️ Se activó el clasificador de respaldo inteligente porque Gemini no respondió correctamente.');
    return this.fallbackCategoryMatcher(description, categories);
  }

  /**
   * Limpieza y formateo de respaldo si la API de Gemini no responde.
   */
  private fallbackParaphrase(text: string): string {
    let cleaned = text
      .replace(/https?:\/\/\S+/gi, '') // Quitar URLs
      .replace(/#\w+/g, '') // Quitar hashtags
      .replace(/\bRT\b/g, '') // Quitar RT
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned.length > 20 && cleaned === cleaned.toUpperCase()) {
      cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
    }

    return cleaned || text;
  }

  /**
   * Parafrasea y resume el texto de un post o artículo para crear una descripción concisa y atractiva.
   */
  async paraphraseText(text: string): Promise<{ paraphrasedText: string }> {
    if (!text || text.trim().length < 5) {
      return { paraphrasedText: text || '' };
    }

    const googleProvider = this.getGoogleProvider();
    if (!googleProvider) {
      console.warn('⚠️ Se activó el parafraseador de respaldo local porque no hay una clave de Gemini configurada.');
      return { paraphrasedText: this.fallbackParaphrase(text) };
    }
    const candidateModels = ['gemini-3.6-flash'];

    for (const modelName of candidateModels) {
      try {
        const prompt = `Eres un redactor y curador tecnológico profesional experto en presentar herramientas, repositorios y aplicaciones de forma atractiva, clara y concisa.

Texto original extraído del post/artículo:
"${text.trim().slice(0, 1500)}"

Instrucciones:
1. Sintetiza la información en 2 o 3 párrafos breves y bien estructurados en español. Separa cada párrafo con una línea en blanco.
2. Elimina mayúsculas sostenidas exageradas, clickbait, hashtags, enlaces rotos, menciones (@usuario) y emojis excesivos.
3. Resalta qué hace la herramienta, sus características principales y por qué es útil o relevante.
4. Devuelve ÚNICAMENTE el texto parafraseado en texto plano, sin comillas envolventes ni encabezados.`;

        const response = await generateText({
          model: googleProvider(modelName),
          maxRetries: 0,
          temperature: 0.3,
          prompt,
        });

        const paraphrased = response.text.trim();
        if (paraphrased.length > 10) {
          return { paraphrasedText: paraphrased };
        }
      } catch (err) {
        console.warn(`⚠️ Error en paraphraseText con ${modelName}:`, err);
        continue;
      }
    }

    // Fallback si la API de Gemini falla o está en pausa
    console.warn('⚠️ Se activó el parafraseador de respaldo local.');
    return { paraphrasedText: this.fallbackParaphrase(text) };
  }
}

export const aiService = new AiService();
