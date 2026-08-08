import argon2 from 'argon2';
import { db } from '../../config/database.js';
import { admins } from '../../db/schema/index.js';
import { eq } from 'drizzle-orm';
import { UnauthorizedError } from '../../shared/errors/http-error.js';
import { LoginInput } from './auth.schemas.js';

export class AuthService {
  async login(data: LoginInput) {
    const [admin] = await db.select().from(admins).where(eq(admins.email, data.email.toLowerCase()));

    if (!admin) {
      throw new UnauthorizedError('Credenciales inválidas');
    }

    const isValidPassword = await argon2.verify(admin.passwordHash, data.password);
    if (!isValidPassword) {
      throw new UnauthorizedError('Credenciales inválidas');
    }

    return {
      id: admin.id,
      email: admin.email,
    };
  }

  async getAdminById(id: string) {
    const [admin] = await db.select().from(admins).where(eq(admins.id, id));
    if (!admin) {
      throw new UnauthorizedError('Administrador no encontrado');
    }
    return {
      id: admin.id,
      email: admin.email,
    };
  }
}

export const authService = new AuthService();
