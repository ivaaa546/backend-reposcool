import { pgTable, uuid, primaryKey } from 'drizzle-orm/pg-core';
import { posts } from './posts.js';
import { tags } from './tags.js';

export const postsTags = pgTable('posts_tags', {
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  tagId: uuid('tag_id').notNull().references(() => tags.id, { onDelete: 'cascade' }),
}, (table) => [
  primaryKey({ columns: [table.postId, table.tagId] }),
]);
