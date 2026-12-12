import type { Prisma, SupportMessage as PrismaMessage } from '@prisma/client';
import { prisma } from '../../config/database.js';
import type { PaginationMeta, SupportMessageRow } from '../../shared/types/index.js';
import { buildPaginationMeta, toIsoString } from '../../shared/utils/helpers.js';

function mapMessage(m: PrismaMessage): SupportMessageRow {
  return {
    id: m.id,
    user: m.userId,
    senderName: m.senderName,
    senderEmail: m.senderEmail,
    subject: m.subject,
    msg: m.msg,
    createdAt: toIsoString(m.createdAt),
  };
}

export const contactRepository = {
  async create(input: {
    userId: number | null;
    senderName: string;
    senderEmail: string;
    subject: string;
    msg: string;
  }): Promise<SupportMessageRow> {
    const created = await prisma.supportMessage.create({
      data: {
        userId: input.userId,
        senderName: input.senderName,
        senderEmail: input.senderEmail,
        subject: input.subject,
        msg: input.msg,
      },
    });
    return mapMessage(created);
  },

  async findAll(): Promise<SupportMessageRow[]> {
    const rows = await prisma.supportMessage.findMany({
      where: { deletedAt: null },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(mapMessage);
  },

  async findAllPaged(options: {
    q?: string;
    sort?: string;
    pageParam?: unknown;
    perPage?: number;
  }): Promise<{ items: SupportMessageRow[]; pagination: PaginationMeta }> {
    const clean = options.q?.trim();
    const where: Prisma.SupportMessageWhereInput = {
      deletedAt: null,
      ...(clean
        ? {
            OR: [
              { senderName: { contains: clean } },
              { senderEmail: { contains: clean } },
              { subject: { contains: clean } },
              { msg: { contains: clean } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.SupportMessageOrderByWithRelationInput[] =
      options.sort === 'oldest'
        ? [{ createdAt: 'asc' }, { id: 'asc' }]
        : [{ createdAt: 'desc' }, { id: 'desc' }];

    const perPage = options.perPage ?? 10;
    const total = await prisma.supportMessage.count({ where });
    const pagination = buildPaginationMeta(total, options.pageParam, perPage);
    const skip = (pagination.currentPage - 1) * perPage;

    const rows = await prisma.supportMessage.findMany({
      where,
      orderBy,
      take: perPage,
      skip,
    });

    return {
      items: rows.map(mapMessage),
      pagination,
    };
  },

  async deleteById(id: number): Promise<boolean> {
    const res = await prisma.supportMessage.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date(), updatedAt: new Date() },
    });
    return res.count > 0;
  },

  async countAll(): Promise<number> {
    return prisma.supportMessage.count({ where: { deletedAt: null } });
  },
};
