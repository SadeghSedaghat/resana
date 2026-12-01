import { ALL_CHANNELS, ChannelType } from '@resana/shared';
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
  private readonly coolDownMs: number = 15000;

  constructor() {
    for (const ch of ALL_CHANNELS) {
      this.circuits.set(ch, {
        state: 'CLOSED',
        consecutiveFailures: 0,
        lastFailureTime: 0,
        openedAt: 0,
      });
    }
  }

  private ensureCircuit(channel: ChannelType): CircuitInfo {
    let info = this.circuits.get(channel);
    if (!info) {
      info = { state: 'CLOSED', consecutiveFailures: 0, lastFailureTime: 0, openedAt: 0 };
      this.circuits.set(channel, info);
    }
    return info;
  }

  public check(channel: ChannelType): void {
    const circuit = this.ensureCircuit(channel);
    const now = Date.now();

    if (circuit.state === 'OPEN') {
      if (now - circuit.openedAt > this.coolDownMs) {
        circuit.state = 'HALF_OPEN';
        logger.warn({ channel }, `Circuit breaker for channel ${channel} transitioned to HALF_OPEN`);
      } else {
        const remaining = Math.ceil((this.coolDownMs - (now - circuit.openedAt)) / 1000);
        throw new Error(
          `Circuit breaker for channel ${channel} is OPEN due to repeated failures (Circuit Breaker OPEN). Retry permitted after ${remaining}s.`
        );
      }
    }
  }

  public recordSuccess(channel: ChannelType): void {
    const circuit = this.ensureCircuit(channel);
    if (circuit.state !== 'CLOSED') {
      logger.info({ channel }, `Circuit breaker for channel ${channel} reset to CLOSED`);
    }
    circuit.state = 'CLOSED';
    circuit.consecutiveFailures = 0;
  }

  public recordFailure(channel: ChannelType): void {
    const circuit = this.ensureCircuit(channel);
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
    return this.ensureCircuit(channel).state;
  }

  public reset(channel?: ChannelType): void {
    if (channel) {
      const info = this.ensureCircuit(channel);
      info.state = 'CLOSED';
      info.consecutiveFailures = 0;
      info.openedAt = 0;
      return;
    }
    for (const info of this.circuits.values()) {
      info.state = 'CLOSED';
      info.consecutiveFailures = 0;
      info.openedAt = 0;
    }
  }
}

export const circuitBreaker = new ChannelCircuitBreaker();
