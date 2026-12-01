import { ChannelType, ListingStatusEnum, OrderStatusEnum, PaymentStatusEnum } from '@resana/shared';

export type ProviderErrorCategory =
  | 'AUTH'
  | 'RATE_LIMIT'
  | 'NETWORK'
  | 'VALIDATION'
  | 'NOT_FOUND'
  | 'UNKNOWN';

export interface StructuredProviderError {
  provider: ChannelType;
  code: string;
  category: ProviderErrorCategory;
  httpStatus: number;
  retryable: boolean;
  message: string;
  messageFa: string;
  details?: Record<string, unknown>;
}

export class MarketplaceProviderError extends Error {
  public readonly structured: StructuredProviderError;

  constructor(structured: StructuredProviderError) {
    super(structured.messageFa || structured.message);
    this.name = 'MarketplaceProviderError';
    this.structured = structured;
  }

  get retryable(): boolean {
    return this.structured.retryable;
  }

  get status(): number {
    return this.structured.httpStatus;
  }
}

export function normalizeProviderError(
  error: unknown,
  provider: ChannelType
): StructuredProviderError {
  if (error instanceof MarketplaceProviderError) {
    return error.structured;
  }

  const errObj = (error || {}) as any;
  const httpStatus = Number(errObj.status || errObj.statusCode || 500);
  const rawMessage = String(errObj.message || 'خطای ناشناخته در ارتباط با مارکت‌پلیس');

  if (httpStatus === 401 || httpStatus === 403 || rawMessage.includes('احراز هویت')) {
    return {
      provider,
      code: 'AUTH_FAILED',
      category: 'AUTH',
      httpStatus: httpStatus === 403 ? 403 : 401,
      retryable: false,
      message: rawMessage,
      messageFa: `خطای احراز هویت در ${provider}: توکن یا دسترسی نامعتبر است (غیرقابل تکرار خودکار).`,
    };
  }

  if (httpStatus === 429 || rawMessage.includes('۴۲۹') || rawMessage.toLowerCase().includes('rate')) {
    return {
      provider,
      code: 'RATE_LIMITED',
      category: 'RATE_LIMIT',
      httpStatus: 429,
      retryable: true,
      message: rawMessage,
      messageFa: `محدودیت نرخ درخواست (429) از سوی ${provider} اعمال شد. در صف تلاش مجدد قرار می‌گیرد.`,
    };
  }

  if (
    httpStatus === 503 ||
    httpStatus === 504 ||
    httpStatus === 502 ||
    rawMessage.includes('503') ||
    rawMessage.includes('504') ||
    rawMessage.toLowerCase().includes('timeout')
  ) {
    return {
      provider,
      code: httpStatus === 504 ? 'GATEWAY_TIMEOUT' : 'SERVICE_UNAVAILABLE',
      category: 'NETWORK',
      httpStatus: httpStatus >= 500 ? httpStatus : 503,
      retryable: true,
      message: rawMessage,
      messageFa: `اختلال موقت شبکه در ارتباط با ${provider} (کد ${httpStatus}). قابل تلاش مجدد با تأخیر تصاعدی.`,
    };
  }

  if (httpStatus === 400 || httpStatus === 422) {
    return {
      provider,
      code: 'VALIDATION_ERROR',
      category: 'VALIDATION',
      httpStatus,
      retryable: false,
      message: rawMessage,
      messageFa: `خطای اعتبارسنجی محتوا توسط ${provider}: ${rawMessage}`,
    };
  }

  if (httpStatus === 404) {
    return {
      provider,
      code: 'NOT_FOUND',
      category: 'NOT_FOUND',
      httpStatus: 404,
      retryable: false,
      message: rawMessage,
      messageFa: `آیتم درخواستی در ${provider} یافت نشد.`,
    };
  }

  return {
    provider,
    code: 'PROVIDER_ERROR',
    category: 'UNKNOWN',
    httpStatus: httpStatus || 500,
    retryable: httpStatus >= 500,
    message: rawMessage,
    messageFa: rawMessage,
  };
}
