import { ChannelType } from '@resana/shared';
import { logger } from './logger';

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

interface CircuitInfo {
  state: CircuitState;
  consecutiveFailures: number;
  lastFailureTime: number;
  openedAt: number;
}

export class ChannelCircuitBreaker {
  private circuits: Map<ChannelType, CircuitInfo> = new Map();
  private readonly failureThreshold: number = 4;
  private readonly coolDownMs: number = 15000; // 15 seconds

  constructor() {
    for (const ch of ['DIGIKALA', 'BASALAM', 'DIVAR'] as ChannelType[]) {
      this.circuits.set(ch, {
        state: 'CLOSED',
        consecutiveFailures: 0,
        lastFailureTime: 0,
        openedAt: 0,
      });
    }
  }

  public check(channel: ChannelType): void {
    const circuit = this.circuits.get(channel)!;
    const now = Date.now();

    if (circuit.state === 'OPEN') {
      if (now - circuit.openedAt > this.coolDownMs) {
        circuit.state = 'HALF_OPEN';
        logger.warn({ channel }, `مدار قطع‌کننده کانال ${channel} به حالت HALF_OPEN تغییر وضعیت داد.`);
      } else {
        const remaining = Math.ceil((this.coolDownMs - (now - circuit.openedAt)) / 1000);
        throw new Error(`مدار ارتباط با ${channel} به دلیل خطاهای متوالی باز است (Circuit Breaker OPEN). تلاش مجدد تا ${remaining} ثانیه دیگر ممکن نیست.`);
      }
    }
  }

  public recordSuccess(channel: ChannelType): void {
    const circuit = this.circuits.get(channel)!;
    if (circuit.state !== 'CLOSED') {
      logger.info({ channel }, `مدار قطع‌کننده کانال ${channel} با موفقیت ریست شد (CLOSED).`);
    }
    circuit.state = 'CLOSED';
    circuit.consecutiveFailures = 0;
  }

  public recordFailure(channel: ChannelType): void {
    const circuit = this.circuits.get(channel)!;
    circuit.consecutiveFailures++;
    circuit.lastFailureTime = Date.now();

    if (circuit.state === 'HALF_OPEN' || circuit.consecutiveFailures >= this.failureThreshold) {
      circuit.state = 'OPEN';
      circuit.openedAt = Date.now();
      logger.error(
        { channel, failures: circuit.consecutiveFailures },
        `مدار قطع‌کننده کانال ${channel} به دلیل ${circuit.consecutiveFailures} خطای پیاپی فعال شد (OPEN).`
      );
    }
  }

  public getState(channel: ChannelType): CircuitState {
    const circuit = this.circuits.get(channel)!;
    return circuit.state;
  }

  public reset(): void {
    for (const info of this.circuits.values()) {
      info.state = 'CLOSED';
      info.consecutiveFailures = 0;
      info.openedAt = 0;
    }
  }
}

export const circuitBreaker = new ChannelCircuitBreaker();
