import { pool } from '../../config/db';

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: 'attendee' | 'organizer';
  created_at: Date;
  updated_at: Date;
}

export const authRepository = {
  async findByEmail(email: string): Promise<UserRow | null> {
    const { rows } = await pool.query<UserRow>('SELECT * FROM users WHERE email = $1', [email]);
    return rows[0] ?? null;
  },

  async create(
    name: string,
    email: string,
    passwordHash: string,
    role: string,
  ): Promise<Omit<UserRow, 'password'>> {
    const { rows } = await pool.query<Omit<UserRow, 'password'>>(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [name, email, passwordHash, role],
    );
    return rows[0];
  },
};
