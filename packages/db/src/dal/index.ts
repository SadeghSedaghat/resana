import { IScopedDAL } from '../types';
import { PrismaScopedDAL } from './prisma';
import { MemoryScopedDAL } from './memory';
import { prisma } from '../client';

export * from './prisma';
export * from './memory';

export type DALDriver = 'prisma' | 'memory';

let defaultDriver: DALDriver =
  process.env.DATABASE_DRIVER === 'prisma' && Boolean(process.env.DATABASE_URL)
    ? 'prisma'
    : 'memory';

export function setDefaultDALDriver(driver: DALDriver) {
  defaultDriver = driver;
}

/**
 * Single shared factory for tenant-scoped data access.
 * Guarantees every query in the application is strictly scoped to the authenticated organizationId.
 */
export function createScopedDAL(organizationId: string, driver?: DALDriver): IScopedDAL {
  const chosenDriver = driver || defaultDriver;
  if (chosenDriver === 'prisma' && process.env.DATABASE_URL) {
    return new PrismaScopedDAL(organizationId, prisma);
  }
  return new MemoryScopedDAL(organizationId);
}
