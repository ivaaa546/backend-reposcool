import { db } from '../../config/database.js';
import { categories, tags } from '../../db/schema/index.js';
import { eq } from 'drizzle-orm';

export class TaxonomyRepository {
  // Categorías
  async findAllCategories() {
    return await db.select().from(categories).orderBy(categories.name);
  }

  async findCategoryById(id: string) {
    const [row] = await db.select().from(categories).where(eq(categories.id, id));
    return row || null;
  }

  async findCategoryBySlug(slug: string) {
    const [row] = await db.select().from(categories).where(eq(categories.slug, slug));
    return row || null;
  }

  async createCategory(name: string, slug: string) {
    const [row] = await db.insert(categories).values({ name, slug }).returning();
    return row;
  }

  async updateCategory(id: string, data: { name?: string; slug?: string }) {
    const [row] = await db.update(categories).set(data).where(eq(categories.id, id)).returning();
    return row || null;
  }

  async deleteCategory(id: string) {
    await db.delete(categories).where(eq(categories.id, id));
  }

  // Etiquetas
  async findAllTags() {
    return await db.select().from(tags).orderBy(tags.name);
  }

  async findTagById(id: string) {
    const [row] = await db.select().from(tags).where(eq(tags.id, id));
    return row || null;
  }

  async findTagBySlug(slug: string) {
    const [row] = await db.select().from(tags).where(eq(tags.slug, slug));
    return row || null;
  }

  async createTag(name: string, slug: string) {
    const [row] = await db.insert(tags).values({ name, slug }).returning();
    return row;
  }

  async updateTag(id: string, data: { name?: string; slug?: string }) {
    const [row] = await db.update(tags).set(data).where(eq(tags.id, id)).returning();
    return row || null;
  }

  async deleteTag(id: string) {
    await db.delete(tags).where(eq(tags.id, id));
  }
}

export const taxonomyRepository = new TaxonomyRepository();
