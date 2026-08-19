import { pgTable, uuid, varchar, text, pgEnum, timestamp, index } from 'drizzle-orm/pg-core';

export const postStatusEnum = pgEnum('post_status', ['active', 'archived']);
export const imageOptionEnum = pgEnum('image_option', ['custom', 'generic', 'none']);

export const posts = pgTable('posts', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  description: text('description').notNull(),
  url: text('url').notNull(),
  sourceUrl: text('source_url'),
  author: varchar('author', { length: 150 }).notNull(),
  language: varchar('language', { length: 10 }).notNull().default('es'),
  status: postStatusEnum('status').default('active').notNull(),
  imageOption: imageOptionEnum('image_option').default('none').notNull(),
  imageUrl: text('image_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('idx_posts_status_created').on(table.status, table.createdAt),
  index('idx_posts_slug').on(table.slug),
]);

export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;
