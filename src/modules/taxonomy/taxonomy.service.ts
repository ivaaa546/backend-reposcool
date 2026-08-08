import { taxonomyRepository } from './taxonomy.repository.js';
import { generateSlug } from '../../shared/utils/slug.js';
import { ConflictError, NotFoundError } from '../../shared/errors/http-error.js';
import { CreateTaxonomyInput, UpdateTaxonomyInput } from './taxonomy.schemas.js';

export class TaxonomyService {
  // Categorías
  async getCategories() {
    return await taxonomyRepository.findAllCategories();
  }

  async createCategory(input: CreateTaxonomyInput) {
    const slug = input.slug || generateSlug(input.name);
    const existing = await taxonomyRepository.findCategoryBySlug(slug);
    if (existing) {
      throw new ConflictError(`La categoría con slug '${slug}' ya existe.`);
    }
    return await taxonomyRepository.createCategory(input.name, slug);
  }

  async updateCategory(id: string, input: UpdateTaxonomyInput) {
    const existing = await taxonomyRepository.findCategoryById(id);
    if (!existing) {
      throw new NotFoundError('Categoría no encontrada');
    }

    const updates: { name?: string; slug?: string } = {};
    if (input.name) updates.name = input.name;
    if (input.slug || input.name) {
      updates.slug = input.slug || generateSlug(input.name || existing.name);
      if (updates.slug !== existing.slug) {
        const slugExists = await taxonomyRepository.findCategoryBySlug(updates.slug);
        if (slugExists) {
          throw new ConflictError(`El slug '${updates.slug}' ya está en uso.`);
        }
      }
    }

    return await taxonomyRepository.updateCategory(id, updates);
  }

  async deleteCategory(id: string) {
    const existing = await taxonomyRepository.findCategoryById(id);
    if (!existing) {
      throw new NotFoundError('Categoría no encontrada');
    }
    await taxonomyRepository.deleteCategory(id);
  }

  // Etiquetas
  async getTags() {
    return await taxonomyRepository.findAllTags();
  }

  async createTag(input: CreateTaxonomyInput) {
    const slug = input.slug || generateSlug(input.name);
    const existing = await taxonomyRepository.findTagBySlug(slug);
    if (existing) {
      throw new ConflictError(`La etiqueta con slug '${slug}' ya existe.`);
    }
    return await taxonomyRepository.createTag(input.name, slug);
  }

  async updateTag(id: string, input: UpdateTaxonomyInput) {
    const existing = await taxonomyRepository.findTagById(id);
    if (!existing) {
      throw new NotFoundError('Etiqueta no encontrada');
    }

    const updates: { name?: string; slug?: string } = {};
    if (input.name) updates.name = input.name;
    if (input.slug || input.name) {
      updates.slug = input.slug || generateSlug(input.name || existing.name);
      if (updates.slug !== existing.slug) {
        const slugExists = await taxonomyRepository.findTagBySlug(updates.slug);
        if (slugExists) {
          throw new ConflictError(`El slug '${updates.slug}' ya está en uso.`);
        }
      }
    }

    return await taxonomyRepository.updateTag(id, updates);
  }

  async deleteTag(id: string) {
    const existing = await taxonomyRepository.findTagById(id);
    if (!existing) {
      throw new NotFoundError('Etiqueta no encontrada');
    }
    await taxonomyRepository.deleteTag(id);
  }
}

export const taxonomyService = new TaxonomyService();
