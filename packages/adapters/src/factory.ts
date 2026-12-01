import { ChannelAdapter } from './types';
import { ChannelType } from '@resana/shared';
import { DigikalaMockProvider } from './adapters/digikala';
import { BasalamMockProvider } from './adapters/basalam';
import { DivarMockProvider } from './adapters/divar';
import { ManualProvider } from './adapters/manual';

const adaptersCache: Partial<Record<ChannelType, ChannelAdapter>> = {};

export function getChannelAdapter(channel: ChannelType, mode?: 'mock' | 'real'): ChannelAdapter {
  const currentMode = mode || (process.env.MARKETPLACE_MODE === 'real' ? 'real' : 'mock');

  if (!adaptersCache[channel]) {
    switch (channel) {
      case 'DIGIKALA':
        adaptersCache[channel] = new DigikalaMockProvider(currentMode);
        break;
      case 'BASALAM':
        adaptersCache[channel] = new BasalamMockProvider(currentMode);
        break;
      case 'DIVAR':
        adaptersCache[channel] = new DivarMockProvider(currentMode);
        break;
      case 'MANUAL':
        adaptersCache[channel] = new ManualProvider();
        break;
      default:
        throw new Error(`کانال پشتیبانی نشده: ${channel}`);
    }
  }

  return adaptersCache[channel]!;
}
