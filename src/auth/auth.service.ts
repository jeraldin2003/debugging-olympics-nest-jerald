import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService, verifyPassword } from '../database/database.service';

interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  role: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  login(username: string, password: string) {
    const user = this.db.db
      .prepare('SELECT * FROM users WHERE username = ?')
      .get(username) as unknown as UserRow | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      throw new UnauthorizedException('Incorrect username or password');
    }

    const access_token = this.jwtService.sign({ sub: user.username, role: user.role });
    return { access_token, token_type: 'bearer' };
  }
}
