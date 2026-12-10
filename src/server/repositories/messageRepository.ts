import type { PaginationMeta, SupportMessageRow } from '../../shared/types.js';
import {
  executeSql,
  queryOne,
  queryRows,
  toIsoString,
  toMySqlDatetime,
} from '../db/client.js';
import { buildPaginationMeta } from '../utils/helpers.js';

interface MessageDbRow {
  id: number;
  user_id: number | null;
  sender_name: string;
  sender_email: string;
  subject: string;
  msg: string;
  created_at: Date | string;
}

function mapMessageRow(m: MessageDbRow): SupportMessageRow {
  return {
    id: m.id,
    user: m.user_id,
    senderName: m.sender_name,
    senderEmail: m.sender_email,
    subject: m.subject,
    msg: m.msg,
    createdAt: toIsoString(m.created_at),
  };
}

export const messageRepository = {
  async create(input: {
    userId: number | null;
    senderName: string;
    senderEmail: string;
    subject: string;
    msg: string;
  }): Promise<SupportMessageRow> {
    const nowDate = new Date();
    const nowSql = toMySqlDatetime(nowDate);
    const res = await executeSql(
      `INSERT INTO support_messages (user_id, sender_name, sender_email, subject, msg, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        input.userId,
        input.senderName,
        input.senderEmail,
        input.subject,
        input.msg,
        nowSql,
        nowSql,
      ]
    );
    return {
      id: res.insertId,
      user: input.userId,
      senderName: input.senderName,
      senderEmail: input.senderEmail,
      subject: input.subject,
      msg: input.msg,
      createdAt: nowDate.toISOString(),
    };
  },

  async findAll(): Promise<SupportMessageRow[]> {
    const rows = await queryRows<MessageDbRow>(
      'SELECT * FROM support_messages WHERE deleted_at IS NULL ORDER BY created_at DESC, id DESC'
    );
    return rows.map(mapMessageRow);
  },

  async findAllPaged(options: {
    q?: string;
    sort?: string;
    pageParam?: unknown;
    perPage?: number;
  }): Promise<{ items: SupportMessageRow[]; pagination: PaginationMeta }> {
    const clean = options.q?.trim().toLowerCase();
    const conditions: string[] = ['deleted_at IS NULL'];
    const params: Array<string | number> = [];
    if (clean) {
      const like = `%${clean}%`;
      conditions.push(
        '(LOWER(sender_name) LIKE ? OR LOWER(sender_email) LIKE ? OR LOWER(subject) LIKE ? OR LOWER(msg) LIKE ?)'
      );
      params.push(like, like, like, like);
    }
    const where = `WHERE ${conditions.join(' AND ')}`;

    const orderBy =
      options.sort === 'oldest' ? 'ORDER BY created_at ASC, id ASC' : 'ORDER BY created_at DESC, id DESC';
    const perPage = options.perPage ?? 10;
    const countRow = await queryOne<{ total: number }>(
      `SELECT COUNT(*) AS total FROM support_messages ${where}`,
      params
    );
    const pagination = buildPaginationMeta(Number(countRow?.total ?? 0), options.pageParam, perPage);
    const offset = (pagination.currentPage - 1) * perPage;
    const rows = await queryRows<MessageDbRow>(
      `SELECT * FROM support_messages ${where} ${orderBy} LIMIT ? OFFSET ?`,
      [...params, perPage, offset]
    );

    return {
      items: rows.map(mapMessageRow),
      pagination,
    };
  },

  async deleteById(id: number): Promise<boolean> {
    const now = toMySqlDatetime();
    const res = await executeSql(
      'UPDATE support_messages SET deleted_at = COALESCE(deleted_at, ?), updated_at = ? WHERE id = ? AND deleted_at IS NULL',
      [now, now, id]
    );
    return res.affectedRows > 0;
  },

  async countAll(): Promise<number> {
    const row = await queryOne<{ count: number }>(
      'SELECT COUNT(*) as count FROM support_messages WHERE deleted_at IS NULL'
    );
    return Number(row?.count ?? 0);
  },
};
