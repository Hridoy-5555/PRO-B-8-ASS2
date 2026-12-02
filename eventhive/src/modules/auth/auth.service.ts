import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { AppError } from '../../utils/app-error';
import { LoginInput, SignupInput } from './auth.schema';
import { authRepository } from './auth.repository';

const SALT_ROUNDS = 10;

export const authService = {
  async signup(input: SignupInput) {
    const existing = await authRepository.findByEmail(input.email);
    if (existing) {
      throw new AppError(409, 'Email is already registered');
    }
    const hash = await bcrypt.hash(input.password, SALT_ROUNDS);
    return authRepository.create(input.name, input.email, hash, input.role ?? 'attendee');
  },

  async login(input: LoginInput) {
    const user = await authRepository.findByEmail(input.email);
    const valid = user ? await bcrypt.compare(input.password, user.password) : false;
    if (!user || !valid) {
      throw new AppError(401, 'Invalid email or password');
    }

    const token = jwt.sign({ id: user.id, role: user.role }, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    });

    return {
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  },
};
