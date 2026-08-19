import { db } from '../../config/database.js';
import { posts, postsCategories, postsTags, categories, tags } from '../../db/schema/index.js';
import { eq, and, or, ilike, desc, inArray } from 'drizzle-orm';
import { CreatePostInput, UpdatePostInput, FilterPostsQuery } from './posts.schemas.js';

export class PostsRepository {
  async findPosts(options: {
    status?: 'active' | 'archived';
    q?: string;
    categorySlug?: string;
    tagSlug?: string;
    page?: number;
    limit?: number;
  }) {
    const page = options.page || 1;
    const limit = options.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [];

    if (options.status) {
      conditions.push(eq(posts.status, options.status));
    }

    if (options.q) {
      const searchTerm = `%${options.q}%`;
      conditions.push(
        or(
          ilike(posts.title, searchTerm),
          ilike(posts.description, searchTerm),
          ilike(posts.author, searchTerm)
        )
      );
    }

    // Si filtra por categoría o etiqueta, obtenemos los IDs correspondientes primero
    if (options.categorySlug) {
      const [catRow] = await db.select().from(categories).where(eq(categories.slug, options.categorySlug));
      if (catRow) {
        const pCatRows = await db.select({ postId: postsCategories.postId }).from(postsCategories).where(eq(postsCategories.categoryId, catRow.id));
        const postIds = pCatRows.map((r) => r.postId);
        if (postIds.length === 0) return { posts: [], total: 0, page, limit, totalPages: 0 };
        conditions.push(inArray(posts.id, postIds));
      } else {
        return { posts: [], total: 0, page, limit, totalPages: 0 };
      }
    }

    if (options.tagSlug) {
      const [tagRow] = await db.select().from(tags).where(eq(tags.slug, options.tagSlug));
      if (tagRow) {
        const pTagRows = await db.select({ postId: postsTags.postId }).from(postsTags).where(eq(postsTags.tagId, tagRow.id));
        const postIds = pTagRows.map((r) => r.postId);
        if (postIds.length === 0) return { posts: [], total: 0, page, limit, totalPages: 0 };
        conditions.push(inArray(posts.id, postIds));
      } else {
        return { posts: [], total: 0, page, limit, totalPages: 0 };
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const postRows = await db
      .select()
      .from(posts)
      .where(whereClause)
      .orderBy(desc(posts.createdAt))
      .limit(limit)
      .offset(offset);

    // Obtener total para paginación
    const allMatching = await db.select({ id: posts.id }).from(posts).where(whereClause);
    const total = allMatching.length;
    const totalPages = Math.ceil(total / limit);

    // Poblar categorías y etiquetas de los posts retornados
    const fullPosts = await Promise.all(postRows.map((post) => this.populatePostRelations(post)));

    return {
      posts: fullPosts,
      total,
      page,
      limit,
      totalPages,
    };
  }

  async findPostByIdOrSlug(idOrSlug: string, onlyActive = true) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);
    const condition = isUuid ? eq(posts.id, idOrSlug) : eq(posts.slug, idOrSlug);

    const [post] = await db.select().from(posts).where(condition);
    if (!post) return null;
    if (onlyActive && post.status !== 'active') return null;

    return await this.populatePostRelations(post);
  }

  async createPost(data: CreatePostInput & { slug: string }) {
    const [newPost] = await db.insert(posts).values({
      title: data.title,
      slug: data.slug,
      description: data.description,
      url: data.url,
      sourceUrl: data.sourceUrl || null,
      author: data.author,
      language: data.language,
      status: data.status,
      imageOption: data.imageOption,
      imageUrl: data.imageUrl || null,
    }).returning();

    // Insertar relaciones con categorías
    if (data.categoryIds && data.categoryIds.length > 0) {
      await db.insert(postsCategories).values(
        data.categoryIds.map((categoryId) => ({
          postId: newPost.id,
          categoryId,
        }))
      );
    }

    // Insertar relaciones con etiquetas
    if (data.tagIds && data.tagIds.length > 0) {
      await db.insert(postsTags).values(
        data.tagIds.map((tagId) => ({
          postId: newPost.id,
          tagId,
        }))
      );
    }

    return await this.populatePostRelations(newPost);
  }

  async updatePost(id: string, data: UpdatePostInput & { slug?: string }) {
    const [updatedPost] = await db.update(posts).set({
      ...(data.title ? { title: data.title } : {}),
      ...(data.slug ? { slug: data.slug } : {}),
      ...(data.description ? { description: data.description } : {}),
      ...(data.url ? { url: data.url } : {}),
      ...(data.sourceUrl !== undefined ? { sourceUrl: data.sourceUrl || null } : {}),
      ...(data.author ? { author: data.author } : {}),
      ...(data.language ? { language: data.language } : {}),
      ...(data.status ? { status: data.status } : {}),
      ...(data.imageOption ? { imageOption: data.imageOption } : {}),
      ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
      updatedAt: new Date(),
    }).where(eq(posts.id, id)).returning();

    if (!updatedPost) return null;

    if (data.categoryIds) {
      await db.delete(postsCategories).where(eq(postsCategories.postId, id));
      if (data.categoryIds.length > 0) {
        await db.insert(postsCategories).values(
          data.categoryIds.map((categoryId) => ({ postId: id, categoryId }))
        );
      }
    }

    if (data.tagIds) {
      await db.delete(postsTags).where(eq(postsTags.postId, id));
      if (data.tagIds.length > 0) {
        await db.insert(postsTags).values(
          data.tagIds.map((tagId) => ({ postId: id, tagId }))
        );
      }
    }

    return await this.populatePostRelations(updatedPost);
  }

  async toggleArchive(id: string) {
    const [post] = await db.select().from(posts).where(eq(posts.id, id));
    if (!post) return null;

    const newStatus = post.status === 'active' ? 'archived' : 'active';
    const [updated] = await db.update(posts).set({ status: newStatus, updatedAt: new Date() }).where(eq(posts.id, id)).returning();
    return await this.populatePostRelations(updated);
  }

  async deletePost(id: string) {
    await db.delete(posts).where(eq(posts.id, id));
  }

  private async populatePostRelations(post: typeof posts.$inferSelect) {
    const catRows = await db
      .select({ id: categories.id, name: categories.name, slug: categories.slug })
      .from(postsCategories)
      .innerJoin(categories, eq(postsCategories.categoryId, categories.id))
      .where(eq(postsCategories.postId, post.id));

    const tagRows = await db
      .select({ id: tags.id, name: tags.name, slug: tags.slug })
      .from(postsTags)
      .innerJoin(tags, eq(postsTags.tagId, tags.id))
      .where(eq(postsTags.postId, post.id));

    return {
      ...post,
      categories: catRows,
      tags: tagRows,
    };
  }
}

export const postsRepository = new PostsRepository();
