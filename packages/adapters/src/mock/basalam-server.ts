import crypto from 'crypto';
import { MarketplaceProviderError } from '../errors';

export const BASALAM_OAUTH_CLIENT = {
  client_id: 'rasana-seller-studio',
  client_secret: 'bs_sec_rasana_demo_2025',
  app_name: 'رسانا — پنل هوشمند مدیریت فروش',
  default_scopes: [
    'vendor.profile.read',
    'vendor.product.read',
    'vendor.product.write',
    'vendor.order.read',
    'customer.order.read',
  ],
};

export interface BasalamAuthorizationCodeRecord {
  code: string;
  clientId: string;
  redirectUri: string;
  scope: string;
  organizationId: string;
  userId: number;
  userName: string;
  userEmail: string;
  vendorId: number;
  vendorTitle: string;
  used: boolean;
  expiresAt: number;
}

export interface BasalamTokenRecord {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  expiresAt: number;
  scope: string;
  clientId: string;
  organizationId: string;
  userId: number;
  userName: string;
  userEmail: string;
  vendorId: number;
  vendorTitle: string;
  revoked: boolean;
  issuedAt: number;
}

export interface BasalamUploadedFile {
  id: string;
  file_name: string;
  path: string;
  mime_type: string;
  size: number;
  file_type: 'product.photo' | string;
  created_at: string;
  creator_user_id: number;
}

export interface BasalamProductRecord {
  id: number;
  vendor_id: number;
  name: string;
  photo: { id: number; url: string };
  photos: { id: number; url: string }[];
  brief: string;
  description: string;
  preparation_days: number;
  weight: number;
  package_weight: number;
  primary_price: number;
  stock: number;
  sku: string;
  category_id: string;
  status: { id: number; title: string };
  created_at: string;
  updated_at: string;
}

export interface BasalamApiTraceEntry {
  id: string;
  timestamp: string;
  method: string;
  endpoint: string;
  statusCode: number;
  summaryFa: string;
}

interface BasalamMockServerState {
  authCodes: Map<string, BasalamAuthorizationCodeRecord>;
  tokensByAccess: Map<string, BasalamTokenRecord>;
  tokensByRefresh: Map<string, BasalamTokenRecord>;
  activeTokenByOrg: Map<string, string>;
  files: Map<string, BasalamUploadedFile>;
  products: Map<number, BasalamProductRecord>;
  traces: BasalamApiTraceEntry[];
  nextFileSeq: number;
  nextProductSeq: number;
}

function stableNumericId(seed: string, base: number): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) % 900000;
  }
  return base + h;
}

const globalForBasalam = globalThis as unknown as {
  __basalam_mock_server_v1__?: BasalamMockServerState;
};

class BasalamMockServer {
  private state: BasalamMockServerState;

  constructor() {
    if (!globalForBasalam.__basalam_mock_server_v1__) {
      globalForBasalam.__basalam_mock_server_v1__ = {
        authCodes: new Map(),
        tokensByAccess: new Map(),
        tokensByRefresh: new Map(),
        activeTokenByOrg: new Map(),
        files: new Map(),
        products: new Map(),
        traces: [],
        nextFileSeq: 238300331,
        nextProductSeq: 100584210,
      };
    }
    this.state = globalForBasalam.__basalam_mock_server_v1__;
  }

  private addTrace(method: string, endpoint: string, statusCode: number, summaryFa: string) {
    this.state.traces.unshift({
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      method,
      endpoint,
      statusCode,
      summaryFa,
    });
    if (this.state.traces.length > 40) {
      this.state.traces.length = 40;
    }
  }

  public getVendorInfoForOrg(organizationId: string, organizationName?: string) {
    const vendorId = stableNumericId(organizationId, 740000);
    const userId = stableNumericId(organizationId, 1040000);
    return {
      userId,
      vendorId,
      vendorIdentifier: `rasana-${organizationId.slice(-6).toLowerCase()}`,
      vendorTitle: organizationName || 'غرفه رسانا شاپ',
    };
  }

  // Step 1/2: Consent Approval -> Issue Single-Use Authorization Code (basalam.com/accounts/sso)
  public issueAuthorizationCode(params: {
    clientId: string;
    redirectUri: string;
    scope: string;
    organizationId: string;
    userName: string;
    userEmail: string;
    organizationName: string;
  }): BasalamAuthorizationCodeRecord {
    if (params.clientId !== BASALAM_OAUTH_CLIENT.client_id) {
      this.addTrace('GET', '/accounts/sso', 400, 'شناسه کلاینت OAuth نامعتبر بود');
      throw new Error('invalid_client: شناسه کلاینت در باسلام ثبت نشده است.');
    }

    const { userId, vendorId, vendorTitle } = this.getVendorInfoForOrg(
      params.organizationId,
      params.organizationName
    );
    const code = `bs_code_${crypto.randomBytes(16).toString('hex')}`;
    const record: BasalamAuthorizationCodeRecord = {
      code,
      clientId: params.clientId,
      redirectUri: params.redirectUri,
      scope: params.scope || BASALAM_OAUTH_CLIENT.default_scopes.join(' '),
      organizationId: params.organizationId,
      userId,
      userName: params.userName,
      userEmail: params.userEmail,
      vendorId,
      vendorTitle,
      used: false,
      expiresAt: Date.now() + 5 * 60 * 1000, // 5-minute TTL per OAuth2 spec
    };

    this.state.authCodes.set(code, record);
    this.addTrace(
      'GET',
      '/accounts/sso',
      302,
      `مجوز دسترسی کاربر صادر و کد یک‌بارمصرف (${code.slice(0, 12)}…) ایجاد شد`
    );
    return record;
  }

  // Step 3: POST https://auth.basalam.com/oauth/token
  public exchangeToken(params: {
    grant_type: 'authorization_code' | 'refresh_token' | string;
    client_id: string;
    client_secret: string;
    redirect_uri?: string;
    code?: string;
    refresh_token?: string;
  }): {
    token_type: 'Bearer';
    expires_in: number;
    access_token: string;
    refresh_token: string;
    scope: string;
    vendor_id: number;
    vendor_title: string;
    user_id: number;
  } {
    if (
      params.client_id !== BASALAM_OAUTH_CLIENT.client_id ||
      params.client_secret !== BASALAM_OAUTH_CLIENT.client_secret
    ) {
      this.addTrace('POST', '/oauth/token', 401, 'عدم تطابق client_id یا client_secret');
      throw new MarketplaceProviderError({
        provider: 'BASALAM',
        code: 'AUTH_FAILED',
        category: 'AUTH',
        httpStatus: 401,
        retryable: false,
        message: 'invalid_client',
        messageFa: 'مشخصات کلاینت (client_id / client_secret) نزد باسلام نامعتبر است.',
      });
    }

    let orgId = '';
    let userId = 0;
    let userName = '';
    let userEmail = '';
    let vendorId = 0;
    let vendorTitle = '';
    let scope = BASALAM_OAUTH_CLIENT.default_scopes.join(' ');

    if (params.grant_type === 'authorization_code') {
      const codeRec = params.code ? this.state.authCodes.get(params.code) : undefined;
      if (!codeRec || codeRec.used || codeRec.expiresAt < Date.now()) {
        this.addTrace('POST', '/oauth/token', 400, 'کد یک‌بارمصرف نامعتبر یا منقضی شده بود');
        throw new MarketplaceProviderError({
          provider: 'BASALAM',
          code: 'AUTH_FAILED',
          category: 'AUTH',
          httpStatus: 400,
          retryable: false,
          message: 'invalid_grant',
          messageFa: 'کد مجوز موقت (authorization_code) نامعتبر، منقضی یا قبلاً مصرف شده است.',
        });
      }
      if (params.redirect_uri && codeRec.redirectUri !== params.redirect_uri) {
        this.addTrace('POST', '/oauth/token', 400, 'redirect_uri با درخواست اولیه مطابقت نداشت');
        throw new MarketplaceProviderError({
          provider: 'BASALAM',
          code: 'VALIDATION_ERROR',
          category: 'VALIDATION',
          httpStatus: 400,
          retryable: false,
          message: 'redirect_uri_mismatch',
          messageFa: 'آدرس بازگشت (redirect_uri) با درخواست اولیه همخوانی ندارد.',
        });
      }
      codeRec.used = true;
      orgId = codeRec.organizationId;
      userId = codeRec.userId;
      userName = codeRec.userName;
      userEmail = codeRec.userEmail;
      vendorId = codeRec.vendorId;
      vendorTitle = codeRec.vendorTitle;
      scope = codeRec.scope;
    } else if (params.grant_type === 'refresh_token') {
      const refRec = params.refresh_token
        ? this.state.tokensByRefresh.get(params.refresh_token)
        : undefined;
      if (!refRec || refRec.revoked) {
        this.addTrace('POST', '/oauth/token', 401, 'توکن بازیابی (refresh_token) نامعتبر بود');
        throw new MarketplaceProviderError({
          provider: 'BASALAM',
          code: 'AUTH_FAILED',
          category: 'AUTH',
          httpStatus: 401,
          retryable: false,
          message: 'invalid_grant',
          messageFa: 'توکن بازیابی نامعتبر یا لغو شده است.',
        });
      }
      refRec.revoked = true;
      orgId = refRec.organizationId;
      userId = refRec.userId;
      userName = refRec.userName;
      userEmail = refRec.userEmail;
      vendorId = refRec.vendorId;
      vendorTitle = refRec.vendorTitle;
      scope = refRec.scope;
    } else {
      throw new MarketplaceProviderError({
        provider: 'BASALAM',
        code: 'VALIDATION_ERROR',
        category: 'VALIDATION',
        httpStatus: 400,
        retryable: false,
        message: 'unsupported_grant_type',
        messageFa: 'نوع grant_type پشتیبانی نمی‌شود.',
      });
    }

    const accessToken = `bs_at_${crypto.randomBytes(20).toString('hex')}`;
    const refreshToken = `bs_rt_${crypto.randomBytes(20).toString('hex')}`;
    const expiresIn = 2592000; // 30 days
    const tokenRecord: BasalamTokenRecord = {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn,
      expiresAt: Date.now() + expiresIn * 1000,
      scope,
      clientId: params.client_id,
      organizationId: orgId,
      userId,
      userName,
      userEmail,
      vendorId,
      vendorTitle,
      revoked: false,
      issuedAt: Date.now(),
    };

    this.state.tokensByAccess.set(accessToken, tokenRecord);
    this.state.tokensByRefresh.set(refreshToken, tokenRecord);
    this.state.activeTokenByOrg.set(orgId, accessToken);

    this.addTrace(
      'POST',
      '/oauth/token',
      200,
      `تبادل کد با access_token و refresh_token برای غرفه #${vendorId} انجام شد`
    );

    return {
      token_type: 'Bearer',
      expires_in: expiresIn,
      access_token: accessToken,
      refresh_token: refreshToken,
      scope,
      vendor_id: vendorId,
      vendor_title: vendorTitle,
      user_id: userId,
    };
  }

  // Helper for direct programmatic / test connection using the same OAuth engine
  public provisionDirectOAuthForOrg(params: {
    organizationId: string;
    userName?: string;
    userEmail?: string;
    organizationName?: string;
  }) {
    const authCode = this.issueAuthorizationCode({
      clientId: BASALAM_OAUTH_CLIENT.client_id,
      redirectUri: 'http://localhost:3000/api/integrations/basalam/oauth/callback',
      scope: BASALAM_OAUTH_CLIENT.default_scopes.join(' '),
      organizationId: params.organizationId,
      userName: params.userName || 'فروشنده رسانا',
      userEmail: params.userEmail || 'demo@rasana.local',
      organizationName: params.organizationName || 'فروشگاه رسانا',
    });

    return this.exchangeToken({
      grant_type: 'authorization_code',
      client_id: BASALAM_OAUTH_CLIENT.client_id,
      client_secret: BASALAM_OAUTH_CLIENT.client_secret,
      redirect_uri: authCode.redirectUri,
      code: authCode.code,
    });
  }

  public revokeOrgSession(organizationId: string) {
    const token = this.state.activeTokenByOrg.get(organizationId);
    if (token) {
      const rec = this.state.tokensByAccess.get(token);
      if (rec) rec.revoked = true;
      this.state.activeTokenByOrg.delete(organizationId);
      this.addTrace('POST', '/oauth/revoke', 200, 'توکن دسترسی غرفه باسلام باطل شد');
    }
  }

  public getActiveTokenForOrg(organizationId: string): BasalamTokenRecord | null {
    const token = this.state.activeTokenByOrg.get(organizationId);
    if (!token) return null;
    const rec = this.state.tokensByAccess.get(token);
    if (!rec || rec.revoked || rec.expiresAt < Date.now()) return null;
    return rec;
  }

  public verifyBearerToken(authHeaderOrToken?: string | null, requiredScope?: string): BasalamTokenRecord {
    const raw = (authHeaderOrToken || '').replace(/^Bearer\s+/i, '').trim();
    const rec = raw ? this.state.tokensByAccess.get(raw) : undefined;
    if (!rec || rec.revoked || rec.expiresAt < Date.now()) {
      throw new MarketplaceProviderError({
        provider: 'BASALAM',
        code: 'AUTH_FAILED',
        category: 'AUTH',
        httpStatus: 401,
        retryable: false,
        message: 'Unauthorized: invalid or expired Bearer token',
        messageFa: 'توکن دسترسی SalamAPI نامعتبر یا منقضی شده است.',
      });
    }
    if (requiredScope && !rec.scope.split(/\s+/).includes(requiredScope)) {
      throw new MarketplaceProviderError({
        provider: 'BASALAM',
        code: 'AUTH_FAILED',
        category: 'AUTH',
        httpStatus: 403,
        retryable: false,
        message: `insufficient_scope: missing ${requiredScope}`,
        messageFa: `مجوز ${requiredScope} در توکن دسترسی وجود ندارد.`,
      });
    }
    return rec;
  }

  // GET https://openapi.basalam.com/v1/users/me (also /v3/users/me)
  public getUsersMe(authHeaderOrToken?: string | null) {
    const tok = this.verifyBearerToken(authHeaderOrToken, 'vendor.profile.read');
    this.addTrace('GET', '/v1/users/me', 200, `پروفایل غرفه #${tok.vendorId} دریافت شد`);
    return {
      id: tok.userId,
      hash_id: `bs_usr_${tok.userId}`,
      name: tok.userName,
      mobile: '09123456789',
      vendor: {
        id: tok.vendorId,
        identifier: `rasana-${tok.organizationId.slice(-6).toLowerCase()}`,
        title: tok.vendorTitle,
        status: { id: 1, title: 'فعال' },
        city: { id: 172, title: 'تهران' },
        is_active: true,
      },
    };
  }

  // Step 1 of product upload: POST https://openapi.basalam.com/v1/files
  public uploadFile(
    authHeaderOrToken: string | null | undefined,
    input: { fileName?: string; path?: string; mimeType?: string; size?: number; fileType?: string }
  ): BasalamUploadedFile {
    const tok = this.verifyBearerToken(authHeaderOrToken, 'vendor.product.write');
    if (input.fileType && input.fileType !== 'product.photo') {
      throw new MarketplaceProviderError({
        provider: 'BASALAM',
        code: 'VALIDATION_ERROR',
        category: 'VALIDATION',
        httpStatus: 422,
        retryable: false,
        message: 'file_type must be product.photo',
        messageFa: 'مقدار file_type برای تصویر محصول باید product.photo باشد.',
      });
    }

    const fileId = String(this.state.nextFileSeq++);
    const record: BasalamUploadedFile = {
      id: fileId,
      file_name: input.fileName || `product-${fileId}.jpg`,
      path: input.path || `/uploads/basalam/${fileId}.jpg`,
      mime_type: input.mimeType || 'image/jpeg',
      size: input.size || 102400,
      file_type: input.fileType || 'product.photo',
      created_at: new Date().toISOString(),
      creator_user_id: tok.userId,
    };

    this.state.files.set(fileId, record);
    this.addTrace('POST', '/v1/files', 200, `تصویر محصول آپلود و شناسه ${fileId} صادر شد`);
    return record;
  }

  // Step 2 of product upload: POST https://openapi.basalam.com/v1/vendors/{vendor_id}/products
  public createVendorProduct(
    authHeaderOrToken: string | null | undefined,
    vendorId: number,
    payload: {
      name: string;
      photo: number;
      photos?: number[];
      brief?: string;
      description: string;
      preparation_days?: number;
      weight?: number;
      package_weight?: number;
      primary_price: number;
      stock: number;
      sku?: string;
      category_id?: string;
    }
  ): BasalamProductRecord {
    const tok = this.verifyBearerToken(authHeaderOrToken, 'vendor.product.write');
    if (tok.vendorId !== vendorId) {
      throw new MarketplaceProviderError({
        provider: 'BASALAM',
        code: 'AUTH_FAILED',
        category: 'AUTH',
        httpStatus: 403,
        retryable: false,
        message: 'vendor_mismatch',
        messageFa: 'شما مجاز به ثبت محصول در غرفه دیگر نیستید.',
      });
    }

    const mainFile = this.state.files.get(String(payload.photo));
    if (!mainFile) {
      throw new MarketplaceProviderError({
        provider: 'BASALAM',
        code: 'VALIDATION_ERROR',
        category: 'VALIDATION',
        httpStatus: 422,
        retryable: false,
        message: 'photo file id not found in /v1/files',
        messageFa: 'شناسه تصویر اصلی (photo) ابتدا باید از طریق /v1/files آپلود شود.',
      });
    }

    const galleryFiles = (payload.photos?.length ? payload.photos : [payload.photo]).map((fid) => {
      const f = this.state.files.get(String(fid)) || mainFile;
      return { id: Number(f.id), url: f.path };
    });

    const prodId = this.state.nextProductSeq++;
    const nowIso = new Date().toISOString();
    const record: BasalamProductRecord = {
      id: prodId,
      vendor_id: vendorId,
      name: payload.name,
      photo: { id: Number(mainFile.id), url: mainFile.path },
      photos: galleryFiles,
      brief: payload.brief || payload.description.slice(0, 140),
      description: payload.description,
      preparation_days: payload.preparation_days ?? 2,
      weight: payload.weight ?? 500,
      package_weight: payload.package_weight ?? 600,
      primary_price: payload.primary_price,
      stock: payload.stock,
      sku: payload.sku || `BS-${prodId}`,
      category_id: payload.category_id || 'cat-digital',
      status: { id: 1, title: 'منتشر شده در غرفه' },
      created_at: nowIso,
      updated_at: nowIso,
    };

    this.state.products.set(prodId, record);
    this.addTrace(
      'POST',
      `/v1/vendors/${vendorId}/products`,
      201,
      `محصول «${payload.name.slice(0, 28)}…» با شناسه ${prodId} در غرفه ثبت شد`
    );
    return record;
  }

  public getVendorProducts(authHeaderOrToken: string | null | undefined, vendorId: number) {
    const tok = this.verifyBearerToken(authHeaderOrToken, 'vendor.product.read');
    if (tok.vendorId !== vendorId) {
      throw new MarketplaceProviderError({
        provider: 'BASALAM',
        code: 'AUTH_FAILED',
        category: 'AUTH',
        httpStatus: 403,
        retryable: false,
        message: 'vendor_mismatch',
        messageFa: 'عدم دسترسی به محصولات این غرفه.',
      });
    }
    const items = Array.from(this.state.products.values()).filter((p) => p.vendor_id === vendorId);
    return {
      data: items,
      total_count: items.length,
      page: 1,
      per_page: 50,
    };
  }

  public updateProduct(
    authHeaderOrToken: string | null | undefined,
    productId: number,
    changes: Partial<{
      name: string;
      description: string;
      primary_price: number;
      stock: number;
      preparation_days: number;
    }>
  ): BasalamProductRecord | null {
    this.verifyBearerToken(authHeaderOrToken, 'vendor.product.write');
    const existing = this.state.products.get(productId);
    if (!existing) return null;
    if (changes.name !== undefined) existing.name = changes.name;
    if (changes.description !== undefined) existing.description = changes.description;
    if (changes.primary_price !== undefined) existing.primary_price = changes.primary_price;
    if (changes.stock !== undefined) existing.stock = changes.stock;
    if (changes.preparation_days !== undefined) existing.preparation_days = changes.preparation_days;
    existing.updated_at = new Date().toISOString();
    this.addTrace('PATCH', `/v1/products/${productId}`, 200, `اطلاعات محصول #${productId} در باسلام به‌روزرسانی شد`);
    return existing;
  }

  public getProductById(productId: number): BasalamProductRecord | undefined {
    return this.state.products.get(productId);
  }

  public getApiTraces(limit: number = 12): BasalamApiTraceEntry[] {
    return this.state.traces.slice(0, limit);
  }

  public clearAll() {
    this.state.authCodes.clear();
    this.state.tokensByAccess.clear();
    this.state.tokensByRefresh.clear();
    this.state.activeTokenByOrg.clear();
    this.state.files.clear();
    this.state.products.clear();
    this.state.traces = [];
  }
}

export const basalamMockServer = new BasalamMockServer();
