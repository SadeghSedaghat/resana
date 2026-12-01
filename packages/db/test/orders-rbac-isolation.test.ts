import { describe, it, expect, beforeEach } from 'vitest';
import {
  MemoryScopedDAL,
  TenantAccessDeniedError,
  createMemoryPasswordResetToken,
  consumeMemoryPasswordResetToken,
  hashPassword,
  verifyPassword,
  findMemoryUserByEmail,
} from '../src';
import { OrderStatus, PaymentStatus, ChannelType } from '@prisma/client';

describe('Multi-Tenant Orders, SyncJobs, AI, and Password Reset Security', () => {
  const ORG_A = 'org-isolation-a';
  const ORG_B = 'org-isolation-b';
  let dalA: MemoryScopedDAL;
  let dalB: MemoryScopedDAL;

  beforeEach(() => {
    dalA = new MemoryScopedDAL(ORG_A);
    dalB = new MemoryScopedDAL(ORG_B);
  });

  it('enforces tenant isolation on Orders and SyncJobs', async () => {
    const orderA = await dalA.createOrder({
      sourceProvider: ChannelType.BASALAM,
      customerName: 'مشتری سازمان الف',
      customerPhone: '09121111111',
      shippingAddress: 'تهران، خیابان آزادی',
      paymentStatus: PaymentStatus.PAID,
      items: [
        { sku: 'SKU-1', title: 'کالای تست', quantity: 2, unitPrice: 1_500_000 },
      ],
    });

    expect(orderA.totalAmount).toBe(3_000_000);

    // Org B cannot see Org A's order in list or by ID
    const ordersB = await dalB.getOrders();
    expect(ordersB.some((o) => o.id === orderA.id)).toBe(false);
    await expect(dalB.getOrderById(orderA.id)).rejects.toThrow(TenantAccessDeniedError);
    await expect(
      dalB.updateOrderStatus(orderA.id, { status: OrderStatus.CONFIRMED })
    ).rejects.toThrow(TenantAccessDeniedError);

    // SyncJob isolation
    const jobA = await dalA.createSyncJob(
      null,
      'CREATE',
      { test: true },
      `idemp-a-${Date.now()}`,
      ChannelType.BASALAM
    );
    await expect(dalB.getSyncJobById(jobA.id)).rejects.toThrow(TenantAccessDeniedError);
    await expect(dalB.cancelSyncJob(jobA.id)).rejects.toThrow(TenantAccessDeniedError);
  });

  it('issues single-use hashed password reset tokens and updates password securely', async () => {
    const issued = createMemoryPasswordResetToken('demo@rasana.local');
    expect(issued).not.toBeNull();

    const newHash = await hashPassword('NewSecurePass99');
    const okFirst = consumeMemoryPasswordResetToken(issued!.token, newHash);
    expect(okFirst).toBe(true);

    // Second reuse of same token must fail
    const okSecond = consumeMemoryPasswordResetToken(issued!.token, newHash);
    expect(okSecond).toBe(false);

    const user = findMemoryUserByEmail('demo@rasana.local');
    expect(await verifyPassword('NewSecurePass99', user.passwordHash)).toBe(true);

    // Restore original demo password hash for subsequent tests
    const origHash = await hashPassword('RasanaDemo@2025!');
    user.passwordHash = origHash;
  });
});
