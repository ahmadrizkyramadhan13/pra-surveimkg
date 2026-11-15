import { Prisma } from '@prisma/client';
import { prisma } from '../prisma';

export interface RecordAuditLogInput {
  actorId: number;
  action: string;
  entity: string;
  entityId: string | number;
  beforeJson?: Prisma.InputJsonValue | null;
  afterJson?: Prisma.InputJsonValue | null;
  ipAddress?: string | null;
}

type PrismaAuditClient = Prisma.TransactionClient | typeof prisma;

export async function recordAuditLog(
  input: RecordAuditLogInput,
  tx: PrismaAuditClient = prisma
) {
  return tx.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      entity: input.entity,
      entityId: String(input.entityId),
      beforeJson: input.beforeJson ?? Prisma.JsonNull,
      afterJson: input.afterJson ?? Prisma.JsonNull,
      ipAddress: input.ipAddress ?? null,
    },
  });
}
