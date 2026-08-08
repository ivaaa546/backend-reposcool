import argon2 from 'argon2';
import { db } from '../config/database.js';
import { admins, categories, tags } from './schema/index.js';
import { eq } from 'drizzle-orm';

async function seed() {
  console.log('🌱 Iniciando seeding de la base de datos...');

  // 1. Crear administrador por defecto si no existe
  const defaultAdminEmail = 'admin@reposcool.com';
  const defaultAdminPassword = 'AdminPassword123!';

  const existingAdmin = await db.select().from(admins).where(eq(admins.email, defaultAdminEmail));

  if (existingAdmin.length === 0) {
    const passwordHash = await argon2.hash(defaultAdminPassword);
    await db.insert(admins).values({
      email: defaultAdminEmail,
      passwordHash,
    });
    console.log(`✅ Administrador por defecto creado: ${defaultAdminEmail} (clave: ${defaultAdminPassword})`);
  } else {
    console.log(`ℹ️ Administrador ${defaultAdminEmail} ya existe.`);
  }

  // 2. Crear categorías iniciales de ejemplo
  const defaultCategories = [
    { name: 'Desarrollo Web', slug: 'desarrollo-web' },
    { name: 'Inteligencia Artificial', slug: 'inteligencia-artificial' },
    { name: 'Herramientas Developer', slug: 'herramientas-developer' },
    { name: 'Recursos de Diseño', slug: 'recursos-diseno' },
  ];

  for (const cat of defaultCategories) {
    const existing = await db.select().from(categories).where(eq(categories.slug, cat.slug));
    if (existing.length === 0) {
      await db.insert(categories).values(cat);
      console.log(`✅ Categoría creada: ${cat.name}`);
    }
  }

  // 3. Crear etiquetas iniciales de ejemplo
  const defaultTags = [
    { name: 'Open Source', slug: 'open-source' },
    { name: 'TypeScript', slug: 'typescript' },
    { name: 'React', slug: 'react' },
    { name: 'CLI', slug: 'cli' },
    { name: 'Gratis', slug: 'gratis' },
  ];

  for (const tag of defaultTags) {
    const existing = await db.select().from(tags).where(eq(tags.slug, tag.slug));
    if (existing.length === 0) {
      await db.insert(tags).values(tag);
      console.log(`✅ Etiqueta creada: ${tag.name}`);
    }
  }

  console.log('✨ Seeding completado exitosamente.');
}

seed().catch((err) => {
  console.error('❌ Error ejecutando seeding:', err);
  process.exit(1);
});
