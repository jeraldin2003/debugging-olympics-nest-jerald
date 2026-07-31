import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateTicketDto } from './dto/create-ticket.dto';

@Injectable()
export class TicketsService {
  constructor(private readonly db: DatabaseService) {}

  list(search: string) {
    const query =
      "SELECT * FROM tickets WHERE title LIKE ? OR description LIKE ?";
    const pattern = `%${search}%`;
    return this.db.db.prepare(query).all(pattern, pattern);
  }

  create(dto: CreateTicketDto, owner: string) {
    const priority = dto.priority ?? 1;
    const description = dto.description ?? '';
    const stmt = this.db.db.prepare(
      "INSERT INTO tickets (title, description, priority, status, owner) VALUES (?, ?, ?, 'open', ?)",
    );
    const result = stmt.run(dto.title, description, priority, owner);
    return {
      id: Number(result.lastInsertRowid),
      title: dto.title,
      description,
      priority,
      status: 'open',
      owner,
    };
  }

  getById(id: number) {
    const row = this.db.db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
    if (!row) {
      throw new NotFoundException('Ticket not found');
    }
    return row;
  }

  updateStatus(id: number, status: string) {
    this.getById(id);
    this.db.db.prepare('UPDATE tickets SET status = ? WHERE id = ?').run(status, id);
    return { id, status };
  }

  remove(id: number) {
    this.db.db.prepare('DELETE FROM tickets WHERE id = ?').run(id);
  }
}
