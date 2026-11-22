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
        logger.warn({ channel }, `Circuit breaker for channel ${channel} transitioned to HALF_OPEN`);
      } else {
        const remaining = Math.ceil((this.coolDownMs - (now - circuit.openedAt)) / 1000);
        throw new Error(`Circuit breaker for channel ${channel} is OPEN due to repeated failures (Circuit Breaker OPEN). Retry permitted after ${remaining}s.`);
      }
    }
  }

  public recordSuccess(channel: ChannelType): void {
    const circuit = this.circuits.get(channel)!;
    if (circuit.state !== 'CLOSED') {
      logger.info({ channel }, `Circuit breaker for channel ${channel} reset to CLOSED`);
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
        `Circuit breaker for channel ${channel} tripped OPEN after ${circuit.consecutiveFailures} consecutive failures`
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
