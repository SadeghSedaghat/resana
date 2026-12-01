import { AITaskTypeEnum, CATEGORIES, CHANNELS, ChannelType, FORBIDDEN_WORDS } from '@resana/shared';

export interface AIProductPromptInput {
  title: string;
  description?: string;
  categoryId: string;
  basePrice?: number;
  attributes?: { name: string; value: string }[];
  taskType: AITaskTypeEnum;
  targetChannel?: ChannelType;
  tone?: 'PROFESSIONAL' | 'FRIENDLY' | 'PERSUASIVE' | 'TECHNICAL';
  imageCount?: number;
}

export interface AIContentResult {
  providerMode: 'DEMO' | 'LIVE';
  providerLabel: string;
  disclaimerFa: string;
  suggestedTitles: string[];
  generatedDescription: string;
  keywords: string[];
  suggestedAttributes: { name: string; value: string }[];
  missingInfoAudit: {
    severity: 'HIGH' | 'MEDIUM' | 'LOW';
    field: string;
    messageFa: string;
  }[];
  marketplaceOptimization: {
    channel: ChannelType;
    channelNameFa: string;
    compliantTitle: string;
    notes: string[];
  }[];
}

export interface AIProvider {
  readonly mode: 'DEMO' | 'LIVE';
  generateProductContent(input: AIProductPromptInput): Promise<AIContentResult>;
}

function stripForbiddenWords(text: string): string {
  let clean = text;
  for (const word of FORBIDDEN_WORDS) {
    clean = clean.replace(new RegExp(word, 'g'), 'استاندارد');
  }
  return clean;
}

function buildMissingInfoAudit(input: AIProductPromptInput) {
  const issues: AIContentResult['missingInfoAudit'] = [];
  if (!input.description || input.description.trim().length < 40) {
    issues.push({
      severity: 'HIGH',
      field: 'description',
      messageFa: 'توضیحات محصول کوتاه است؛ درج مشخصات فنی و مزایای کلیدی نرخ تبدیل را افزایش می‌دهد.',
    });
  }
  if (!input.attributes || input.attributes.length < 2) {
    issues.push({
      severity: 'MEDIUM',
      field: 'attributes',
      messageFa: 'حداقل ۲ ویژگی ساختاریافته (مانند برند، جنس یا گارانتی) برای فیلترهای مارکت‌پلیس پیشنهاد می‌شود.',
    });
  }
  if ((input.imageCount ?? 0) < 3) {
    issues.push({
      severity: 'HIGH',
      field: 'images',
      messageFa: 'برای انتشار موفق در دیجی‌کالا حداقل ۳ تصویر با زاویه‌های مختلف الزامی است.',
    });
  }
  if (input.title.length > 70) {
    issues.push({
      severity: 'LOW',
      field: 'title',
      messageFa: 'عنوان فعلی بیش از ۷۰ کاراکتر است و برای ثبت آگهی در دیوار باید خلاصه‌سازی شود.',
    });
  }
  if (!input.basePrice || input.basePrice <= 0) {
    issues.push({
      severity: 'HIGH',
      field: 'basePrice',
      messageFa: 'قیمت پایه معتبر ثبت نشده است.',
    });
  }
  return issues;
}

export class DemoAIProvider implements AIProvider {
  public readonly mode = 'DEMO' as const;

  async generateProductContent(input: AIProductPromptInput): Promise<AIContentResult> {
    const cleanTitle = stripForbiddenWords(input.title.trim());
    const category = CATEGORIES.find((c) => c.id === input.categoryId);
    const categoryName = category?.nameFa || 'کالای فروشگاهی';

    const toneIntro =
      input.tone === 'TECHNICAL'
        ? 'طراحی مهندسی‌شده با تمرکز بر دوام، عملکرد دقیق و استانداردهای کیفی بالا.'
        : input.tone === 'FRIENDLY'
        ? 'یک انتخاب هوشمندانه و کاربردی برای استفاده روزمره با کیفیت تضمین‌شده.'
        : input.tone === 'PERSUASIVE'
        ? 'ترکیبی ایده‌آل از کیفیت ممتاز، طراحی مدرن و ارزش خرید استثنایی.'
        : 'محصولی استاندارد و باکیفیت مناسب خریداران حرفه‌ای و فروشگاه‌های چندکاناله.';

    const baseWords = cleanTitle
      .replace(/[،؛.!؟()]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .slice(0, 5);

    const suggestedTitles = [
      cleanTitle.slice(0, 95),
      `${cleanTitle.slice(0, 52)} | کیفیت ممتاز و ارسال سریع`,
      `${cleanTitle.slice(0, 50)} - مناسب ${categoryName}`,
    ].map((t) => stripForbiddenWords(t));

    const existingSpecs = (input.attributes || [])
      .map((a) => `• ${a.name}: ${a.value}`)
      .join('\n');

    const generatedDescription = stripForbiddenWords(
      [
        `${cleanTitle} یکی از محصولات منتخب در دسته‌بندی ${categoryName} است که با بهره‌گیری از متریال باکیفیت تولید و عرضه می‌گردد.`,
        toneIntro,
        input.description ? `\nخلاصه ویژگی‌ها:\n${input.description.trim()}` : '',
        existingSpecs ? `\nمشخصات کلیدی:\n${existingSpecs}` : '',
        `\nمزایای خرید از فروشگاه:\n• کنترل کیفیت پیش از ارسال و بسته‌بندی ایمن\n• تطابق کامل مشخصات ثبت‌شده با کالای ارسالی\n• پشتیبانی پاسخگو برای پیگیری سفارش`,
      ]
        .filter(Boolean)
        .join('\n')
    );

    const keywords = Array.from(
      new Set([
        ...baseWords,
        categoryName,
        'خرید آنلاین',
        'کیفیت بالا',
        'ارسال سریع',
        'فروشگاه معتبر',
      ])
    ).slice(0, 8);

    const defaultAttrsByCategory: Record<string, { name: string; value: string }[]> = {
      'cat-digital': [
        { name: 'وضعیت کالا', value: 'آکبند و تست‌شده' },
        { name: 'اقلام همراه', value: 'دفترچه راهنما و بسته‌بندی ایمن' },
        { name: 'گارانتی', value: 'ضمانت سلامت فیزیکی و اصالت عملکرد' },
      ],
      'cat-home': [
        { name: 'جنس بدنه', value: 'متریال مقاوم استاندارد' },
        { name: 'کاربری', value: 'خانگی و روزمره' },
      ],
      'cat-beauty': [
        { name: 'نوع بسته‌بندی', value: 'پلمپ بهداشتی' },
        { name: 'شرایط نگهداری', value: 'دور از نور مستقیم خورشید' },
      ],
    };

    const suggestedAttributes = [
      ...(input.attributes || []),
      ...(defaultAttrsByCategory[input.categoryId] || [
        { name: 'دسته‌بندی', value: categoryName },
        { name: 'وضعیت', value: 'نو و آماده ارسال' },
      ]),
    ].slice(0, 6);

    const channelsToOptimize: ChannelType[] = input.targetChannel
      ? [input.targetChannel]
      : ['BASALAM', 'DIVAR', 'DIGIKALA'];

    const marketplaceOptimization = channelsToOptimize.map((ch) => {
      const meta = CHANNELS[ch];
      const truncatedTitle =
        cleanTitle.length > meta.maxTitleLength
          ? cleanTitle.slice(0, meta.maxTitleLength - 3).trim() + '...'
          : cleanTitle;

      const notes: string[] = [];
      if (ch === 'DIVAR') {
        notes.push(`عنوان کوتاه‌شده برای سقف ۷۰ کاراکتر دیوار (${truncatedTitle.length} کاراکتر).`);
        notes.push('حداکثر ۵ تصویر واقعی بدون واترمارک پیشنهاد می‌شود.');
      } else if (ch === 'DIGIKALA') {
        notes.push('عبارات ممنوعه حذف شد؛ حداقل ۳ تصویر باکیفیت مورد نیاز است.');
        notes.push('قیمت پایه به صورت خودکار برای ارسال به ریال (×۱۰) تبدیل می‌شود.');
      } else if (ch === 'BASALAM') {
        notes.push('لحن صمیمی و شفاف برای غرفه باسلام و تاکید بر تجربه خریدار.');
      } else {
        notes.push('بهینه‌سازی‌شده برای کاتالوگ اختصاصی فروشگاه.');
      }

      return {
        channel: ch,
        channelNameFa: meta.nameFa,
        compliantTitle: truncatedTitle,
        notes,
      };
    });

    return {
      providerMode: 'DEMO',
      providerLabel: 'Demo AI Engine (حالت دمو - بدون کلید API)',
      disclaimerFa:
        'این محتوا در حالت دمو (Demo Mode) با موتور هوشمند قاعده‌محور تولید شده است و خروجی API خارجی نیست. می‌توانید پیش از ذخیره آن را ویرایش کنید.',
      suggestedTitles,
      generatedDescription,
      keywords,
      suggestedAttributes,
      missingInfoAudit: buildMissingInfoAudit(input),
      marketplaceOptimization,
    };
  }
}

export class OpenAICompatibleAIProvider implements AIProvider {
  public readonly mode = 'LIVE' as const;

  constructor(
    private readonly apiKey: string,
    private readonly baseUrl: string = process.env.AI_API_BASE_URL || 'https://api.openai.com/v1',
    private readonly model: string = process.env.AI_MODEL || 'gpt-4o-mini'
  ) {}

  async generateProductContent(input: AIProductPromptInput): Promise<AIContentResult> {
    const prompt = `You are an Iranian e-commerce catalog assistant. Generate JSON only (no markdown) with fields:
suggestedTitles (array of 3 Persian titles),
generatedDescription (rich Persian description without forbidden words like فیک/کپی/اورجینال),
keywords (array of 6 Persian keywords),
suggestedAttributes (array of {name, value} in Persian).
Product: title="${input.title}", category="${input.categoryId}", description="${input.description || ''}", tone="${input.tone || 'PROFESSIONAL'}".`;

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.5,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!res.ok) {
      throw new Error(`AI provider returned HTTP ${res.status}`);
    }

    const json = await res.json();
    const rawContent = json.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(rawContent.replace(/```json|```/g, '').trim());
    const demoFallback = await new DemoAIProvider().generateProductContent(input);

    return {
      ...demoFallback,
      providerMode: 'LIVE',
      providerLabel: `Live LLM (${this.model})`,
      disclaimerFa: `تولیدشده توسط مدل ${this.model} از طریق کلید API پیکربندی‌شده.`,
      suggestedTitles: parsed.suggestedTitles || demoFallback.suggestedTitles,
      generatedDescription: parsed.generatedDescription || demoFallback.generatedDescription,
      keywords: parsed.keywords || demoFallback.keywords,
      suggestedAttributes: parsed.suggestedAttributes || demoFallback.suggestedAttributes,
    };
  }
}

export function getAIProvider(): AIProvider {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (apiKey && apiKey.length > 10) {
    return new OpenAICompatibleAIProvider(apiKey);
  }
  return new DemoAIProvider();
}
