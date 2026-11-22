import { ChannelAdapter } from './types';
import { ChannelType } from '@resana/shared';
import { DigikalaAdapter } from './adapters/digikala';
import { BasalamAdapter } from './adapters/basalam';
import { DivarAdapter } from './adapters/divar';

const adaptersCache: Partial<Record<ChannelType, ChannelAdapter>> = {};

export function getChannelAdapter(channel: ChannelType, mode?: 'mock' | 'real'): ChannelAdapter {
  const currentMode = mode || (process.env.MARKETPLACE_MODE === 'real' ? 'real' : 'mock');

  if (!adaptersCache[channel]) {
    switch (channel) {
      case 'DIGIKALA':
        adaptersCache[channel] = new DigikalaAdapter(currentMode);
        break;
      case 'BASALAM':
        adaptersCache[channel] = new BasalamAdapter(currentMode);
        break;
      case 'DIVAR':
        adaptersCache[channel] = new DivarAdapter(currentMode);
        break;
      default:
        throw new Error(`کانال پشتیبانی نشده: ${channel}`);
    }
  }

  return adaptersCache[channel]!;
}
