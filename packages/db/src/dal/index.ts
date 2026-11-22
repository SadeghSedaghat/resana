import { IScopedDAL } from '../types';
import { PrismaScopedDAL } from './prisma';
import { MemoryScopedDAL } from './memory';
import { prisma } from '../client';

export * from './prisma';
export * from './memory';

export type DALDriver = 'prisma' | 'memory';

let defaultDriver: DALDriver = process.env.DATABASE_DRIVER === 'memory' ? 'memory' : 'prisma';

export function setDefaultDALDriver(driver: DALDriver) {
  defaultDriver = driver;
}

/**
 * Single shared factory for tenant-scoped data access.
 * Guarantees every query in the application is strictly scoped to the authenticated sellerId.
 */
export function createScopedDAL(sellerId: string, driver?: DALDriver): IScopedDAL {
  const chosenDriver = driver || defaultDriver;
  if (chosenDriver === 'memory') {
    return new MemoryScopedDAL(sellerId);
  }
  return new PrismaScopedDAL(sellerId, prisma);
}
