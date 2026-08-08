import { pgTable, uuid, primaryKey } from 'drizzle-orm/pg-core';
import { posts } from './posts.js';
import { categories } from './categories.js';

export const postsCategories = pgTable('posts_categories', {
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  categoryId: uuid('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
}, (table) => [
  primaryKey({ columns: [table.postId, table.categoryId] }),
]);
