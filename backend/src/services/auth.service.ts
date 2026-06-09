import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/database';
import { config } from '../config/env';

export class AuthService {
  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
  }

  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static generateTokens(userId: string, email: string) {
    const accessToken = jwt.sign(
      { userId, email },
      config.JWT_SECRET,
      { expiresIn: config.JWT_EXPIRY }
    );

    const refreshToken = jwt.sign(
      { userId, email },
      config.JWT_SECRET,
      { expiresIn: config.JWT_REFRESH_EXPIRY }
    );

    return { accessToken, refreshToken };
  }

  static async register(email: string, password: string, fullName: string) {
    // Check if user already exists
    const existingUser = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      throw { statusCode: 409, message: 'Email already registered' };
    }

    const passwordHash = await this.hashPassword(password);

    const result = await query(
      'INSERT INTO users (email, password_hash, full_name) VALUES ($1, $2, $3) RETURNING id, email',
      [email, passwordHash, fullName]
    );

    const user = result.rows[0];
    const tokens = this.generateTokens(user.id, user.email);

    return { user, ...tokens };
  }

  static async login(email: string, password: string) {
    const result = await query('SELECT id, email, password_hash FROM users WHERE email = $1', [email]);
    
    if (result.rows.length === 0) {
      throw { statusCode: 401, message: 'Invalid email or password' };
    }

    const user = result.rows[0];
    const isPasswordValid = await this.verifyPassword(password, user.password_hash);

    if (!isPasswordValid) {
      throw { statusCode: 401, message: 'Invalid email or password' };
    }

    const tokens = this.generateTokens(user.id, user.email);
    return { user: { id: user.id, email: user.email }, ...tokens };
  }
}
