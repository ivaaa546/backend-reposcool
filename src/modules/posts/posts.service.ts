import { postsRepository } from './posts.repository.js';
import { generateSlug } from '../../shared/utils/slug.js';
import { NotFoundError, ConflictError } from '../../shared/errors/http-error.js';
import { CreatePostInput, UpdatePostInput, FilterPostsQuery } from './posts.schemas.js';

export class PostsService {
  async getPublicPosts(query: FilterPostsQuery) {
    return await postsRepository.findPosts({
      status: 'active',
      q: query.q,
      categorySlug: query.category,
      tagSlug: query.tag,
      page: query.page,
      limit: query.limit,
    });
  }

  async getAdminPosts(query: FilterPostsQuery) {
    return await postsRepository.findPosts({
      q: query.q,
      categorySlug: query.category,
      tagSlug: query.tag,
      page: query.page,
      limit: query.limit,
    });
  }

  async getPublicPostBySlug(slug: string) {
    const post = await postsRepository.findPostByIdOrSlug(slug, true);
    if (!post) {
      throw new NotFoundError('Publicación no encontrada o archivada');
    }
    return post;
  }

  async createPost(input: CreatePostInput) {
    let slug = generateSlug(input.title);
    const existing = await postsRepository.findPostByIdOrSlug(slug, false);

    if (existing) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    return await postsRepository.createPost({
      ...input,
      slug,
    });
  }

  async updatePost(id: string, input: UpdatePostInput) {
    const existing = await postsRepository.findPostByIdOrSlug(id, false);
    if (!existing) {
      throw new NotFoundError('Publicación no encontrada');
    }

    let slug = existing.slug;
    if (input.title && input.title !== existing.title) {
      slug = generateSlug(input.title);
      const slugExists = await postsRepository.findPostByIdOrSlug(slug, false);
      if (slugExists && slugExists.id !== id) {
        slug = `${slug}-${Date.now().toString().slice(-4)}`;
      }
    }

    return await postsRepository.updatePost(id, {
      ...input,
      slug,
    });
  }

  async toggleArchive(id: string) {
    const post = await postsRepository.toggleArchive(id);
    if (!post) {
      throw new NotFoundError('Publicación no encontrada');
    }
    return post;
  }

  async deletePost(id: string) {
    const existing = await postsRepository.findPostByIdOrSlug(id, false);
    if (!existing) {
      throw new NotFoundError('Publicación no encontrada');
    }
    await postsRepository.deletePost(id);
  }
}

export const postsService = new PostsService();
