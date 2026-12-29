import { prisma } from './db'
import type { Prisma } from '@prisma/client'

type DbClient = Prisma.TransactionClient | typeof prisma

export async function createAuditLog(params: {
  userId?: string
  action: string
  entity: string
  entityId?: string
  oldData?: unknown
  newData?: unknown
  ipAddress?: string
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        oldData: params.oldData ? JSON.stringify(params.oldData) : null,
        newData: params.newData ? JSON.stringify(params.newData) : null,
        ipAddress: params.ipAddress,
      },
    })
  } catch (error) {
    console.error('Failed to create audit log:', error)
  }
}

export async function getProductStock(
  productId: string,
  variantId?: string | null,
  db: DbClient = prisma
): Promise<number> {
  const result = await db.inventoryBatch.aggregate({
    where: {
      productId,
      variantId: variantId ?? null,
      remainingQty: { gt: 0 },
      OR: [
        { expiryDate: null },
        { expiryDate: { gt: new Date() } },
      ],
    },
    _sum: { remainingQty: true },
  })
  
  return result._sum.remainingQty || 0
}

export async function allocateStock(
  productId: string,
  quantity: number,
  variantId?: string | null,
  db?: Prisma.TransactionClient
): Promise<boolean> {
  if (quantity <= 0) return false

  const execute = async (tx: DbClient): Promise<boolean> => {
    // FEFO: First Expiring First Out
    const batches = await tx.inventoryBatch.findMany({
      where: {
        productId,
        variantId: variantId ?? null,
        remainingQty: { gt: 0 },
        OR: [
          { expiryDate: null },
          { expiryDate: { gt: new Date() } },
        ],
      },
      orderBy: [
        { expiryDate: 'asc' },
        { createdAt: 'asc' },
      ],
    })

    let remaining = quantity
    const allocations: Array<{ batchId: string; qty: number }> = []

    for (const batch of batches) {
      if (remaining <= 0) break
      const allocate = Math.min(batch.remainingQty, remaining)
      allocations.push({ batchId: batch.id, qty: allocate })
      remaining -= allocate
    }

    if (remaining > 0) return false // Insufficient stock

    for (const a of allocations) {
      // Conditional update prevents overselling under concurrent checkouts
      const res = await tx.inventoryBatch.updateMany({
        where: { id: a.batchId, remainingQty: { gte: a.qty } },
        data: { remainingQty: { decrement: a.qty } },
      })
      if (res.count !== 1) {
        return false
      }
    }

    const totalStock = await getProductStock(productId, variantId, tx)
    await tx.inventoryAdjustment.create({
      data: {
        productId,
        variantId: variantId ?? null,
        type: 'SALE',
        quantity: -quantity,
        previousQty: totalStock + quantity,
        newQty: totalStock,
        reason: 'Order placed',
      },
    })

    return true
  }

  if (db) {
    return execute(db)
  }

  return prisma.$transaction(async (tx) => {
    const ok = await execute(tx)
    if (!ok) {
      throw new Error('INSUFFICIENT_STOCK')
    }
    return true
  }).catch((err) => {
    if (err instanceof Error && err.message === 'INSUFFICIENT_STOCK') {
      return false
    }
    throw err
  })
}

export async function returnStock(
  productId: string,
  quantity: number,
  variantId?: string | null,
  reason?: string,
  db: DbClient = prisma
): Promise<void> {
  if (quantity <= 0) return
  const currentStock = await getProductStock(productId, variantId, db)
  
  // Add back as a new batch
  await db.inventoryBatch.create({
    data: {
      productId,
      variantId: variantId ?? null,
      quantity,
      remainingQty: quantity,
      notes: `Returned stock: ${reason || 'Order cancelled/refunded'}`,
    },
  })

  await db.inventoryAdjustment.create({
    data: {
      productId,
      variantId: variantId ?? null,
      type: 'RETURN',
      quantity,
      previousQty: currentStock,
      newQty: currentStock + quantity,
      reason: reason || 'Order cancelled/refunded',
    },
  })
}

export async function getSetting(key: string): Promise<string | null> {
  const setting = await prisma.setting.findUnique({ where: { key } })
  return setting?.value || null
}

export async function setSetting(key: string, value: string, group?: string, label?: string): Promise<void> {
  await prisma.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value, group: group || 'general', label },
  })
}
