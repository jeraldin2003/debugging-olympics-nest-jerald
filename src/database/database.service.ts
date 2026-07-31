import { Injectable, OnModuleInit } from '@nestjs/common';
import { DatabaseSync } from 'node:sqlite';
import { pbkdf2Sync, randomBytes } from 'node:crypto';

const PBKDF2_ITERATIONS = 200_000;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const digest = pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, 32, 'sha256');
  return `${salt.toString('hex')}$${digest.toString('hex')}`;
}

export function verifyPassword(plain: string, hashed: string): boolean {
  const [saltHex, digestHex] = hashed.split('$');
  const salt = Buffer.from(saltHex, 'hex');
  const expected = pbkdf2Sync(plain, salt, PBKDF2_ITERATIONS, 32, 'sha256');
  return expected.toString('hex') === digestHex;
}

@Injectable()
export class DatabaseService implements OnModuleInit {
  readonly db = new DatabaseSync(':memory:');

  onModuleInit() {
    this.db.exec(`
      CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL
      );

      CREATE TABLE tickets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        priority INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'open',
        owner TEXT NOT NULL
      );
    `);

    const insertUser = this.db.prepare(
      'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
    );
    insertUser.run('admin', hashPassword('admin123'), 'admin');
    insertUser.run('trainee', hashPassword('trainee123'), 'user');

    const insertTicket = this.db.prepare(
      "INSERT INTO tickets (title, description, priority, status, owner) VALUES (?, ?, ?, ?, ?)",
    );
    insertTicket.run('Robot arm stuck', 'Arm #4 stopped mid-cycle on line 2', 3, 'open', 'trainee');
    insertTicket.run('Battery low warning', 'Fleet unit R-12 reporting low battery', 2, 'open', 'trainee');
    insertTicket.run('Sensor calibration drift', 'Lidar drifting out of spec on R-07', 4, 'in_progress', 'admin');
  }
}
