export function buildOpenApiSpec() {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Rasana Multi-Marketplace Platform API',
      version: '2.0.0',
      description:
        'Production-oriented REST API for Rasana multi-tenant marketplace management, synchronization, order processing, CSV/XLSX import/export, AI content assistant, and RBAC.',
    },
    servers: [{ url: '/api', description: 'Rasana Next.js API Server' }],
    components: {
      securitySchemes: {
        SessionCookie: {
          type: 'apiKey',
          in: 'cookie',
          name: 'next-auth.session-token',
          description: 'HTTP-only signed JWT session cookie issued by NextAuth / /api/auth/login',
        },
      },
    },
    security: [{ SessionCookie: [] }],
    paths: {
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Register new user + organization (OWNER role)',
          security: [],
          responses: { '201': { description: 'Registered' }, '400': { description: 'Validation error' }, '429': { description: 'Rate limited' } },
        },
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Authenticate credentials and issue session cookie',
          security: [],
          responses: { '200': { description: 'Authenticated' }, '401': { description: 'Invalid credentials' }, '429': { description: 'Rate limited' } },
        },
      },
      '/auth/logout': {
        post: { tags: ['Auth'], summary: 'Invalidate session and clear cookies', responses: { '200': { description: 'Logged out' } } },
      },
      '/auth/me': {
        get: { tags: ['Auth'], summary: 'Get authenticated user, active organization, role, and permissions', responses: { '200': { description: 'Current context' }, '401': { description: 'Unauthorized' } } },
      },
      '/auth/forgot-password': {
        post: { tags: ['Auth'], summary: 'Request password reset token', security: [], responses: { '200': { description: 'Reset token issued (demo preview link returned in local mode)' } } },
      },
      '/auth/reset-password': {
        post: { tags: ['Auth'], summary: 'Reset password using valid token', security: [], responses: { '200': { description: 'Password updated' }, '400': { description: 'Invalid/expired token' } } },
      },
      '/auth/switch-org': {
        post: { tags: ['Auth'], summary: 'Switch active organization for current user', responses: { '200': { description: 'Active org updated' }, '403': { description: 'Not a member' } } },
      },
      '/products': {
        get: { tags: ['Products'], summary: 'List organization products with search, filters, sorting, and pagination', responses: { '200': { description: 'Paginated products' } } },
        post: { tags: ['Products'], summary: 'Create product (requires products:write)', responses: { '201': { description: 'Created' }, '403': { description: 'Forbidden' } } },
      },
      '/products/{id}': {
        get: { tags: ['Products'], summary: 'Get product details (tenant-isolated)', responses: { '200': { description: 'Product' }, '403': { description: 'Tenant access denied' }, '404': { description: 'Not found' } } },
        patch: { tags: ['Products'], summary: 'Update product & enqueue sync jobs', responses: { '200': { description: 'Updated' } } },
        delete: { tags: ['Products'], summary: 'Soft-delete product (requires products:delete)', responses: { '200': { description: 'Deleted' } } },
      },
      '/products/bulk': {
        post: { tags: ['Products'], summary: 'Bulk delete, status update, or marketplace sync', responses: { '200': { description: 'Bulk operation completed' } } },
      },
      '/products/import': {
        get: { tags: ['Products'], summary: 'List CSV/XLSX import history', responses: { '200': { description: 'Import jobs' } } },
        post: { tags: ['Products'], summary: 'Preview or commit CSV/XLSX product import with validation & duplicate SKU detection', responses: { '200': { description: 'Preview/Import result' } } },
      },
      '/products/export': {
        get: { tags: ['Products'], summary: 'Export organization products to CSV or XLSX', responses: { '200': { description: 'Binary file download' } } },
      },
      '/orders': {
        get: { tags: ['Orders'], summary: 'List organization orders with search and filters', responses: { '200': { description: 'Orders list' } } },
        post: { tags: ['Orders'], summary: 'Create manual order', responses: { '201': { description: 'Created' } } },
      },
      '/orders/{id}': {
        get: { tags: ['Orders'], summary: 'Get order details (tenant-isolated)', responses: { '200': { description: 'Order details' }, '403': { description: 'Tenant access denied' } } },
      },
      '/orders/{id}/status': {
        patch: { tags: ['Orders'], summary: 'Transition order status (PENDING -> CONFIRMED -> PROCESSING -> SHIPPED -> DELIVERED / CANCELLED)', responses: { '200': { description: 'Status updated' } } },
      },
      '/integrations': {
        get: { tags: ['Integrations'], summary: 'List marketplace providers (Basalam, Divar, Digikala Mock & Manual) and health summary', responses: { '200': { description: 'Providers list' } } },
      },
      '/integrations/{provider}/status': {
        get: { tags: ['Integrations'], summary: 'Get provider connection status and job counters', responses: { '200': { description: 'Provider status' } } },
      },
      '/integrations/{provider}/connect-demo': {
        post: { tags: ['Integrations'], summary: 'Connect simulated demo marketplace integration', responses: { '200': { description: 'Connected' } } },
      },
      '/integrations/{provider}/disconnect': {
        post: { tags: ['Integrations'], summary: 'Disconnect marketplace integration', responses: { '200': { description: 'Disconnected' } } },
      },
      '/integrations/{provider}/sync': {
        post: { tags: ['Integrations'], summary: 'Trigger synchronization for provider', responses: { '200': { description: 'Sync triggered' } } },
      },
      '/integrations/{provider}/simulate-failure': {
        post: { tags: ['Integrations'], summary: 'Configure simulated API failure mode (NONE, AUTH, RATE_LIMIT, NETWORK, VALIDATION)', responses: { '200': { description: 'Simulation updated' } } },
      },
      '/basalam/booth': {
        get: { tags: ['Basalam Replica'], summary: 'Get authenticated vendor booth products, encrypted SalamAPI OAuth2 connection metadata, live API traces, and Basalam order counters', responses: { '200': { description: 'Booth payload' } } },
      },
      '/integrations/basalam/oauth/start': {
        get: { tags: ['Basalam OAuth2'], summary: 'Start OAuth2 Authorization Code Flow (redirects to /basalam/accounts/sso with client_id, scope, redirect_uri, state)', responses: { '302': { description: 'Redirect to Basalam SSO consent screen' } } },
      },
      '/integrations/basalam/oauth/callback': {
        get: { tags: ['Basalam OAuth2'], summary: 'Verify CSRF state, exchange authorization_code at POST /api/mock-basalam/oauth/token, call GET /v1/users/me, and encrypt tokens with AES-256-GCM', responses: { '302': { description: 'Redirect back to Rasana UI' } } },
      },
      '/mock-basalam/oauth/token': {
        post: { tags: ['Mock Basalam SalamAPI'], summary: 'Mirrors POST https://auth.basalam.com/oauth/token (authorization_code & refresh_token grants)', security: [], responses: { '200': { description: 'Bearer access_token + refresh_token' } } },
      },
      '/mock-basalam/v1/users/me': {
        get: { tags: ['Mock Basalam SalamAPI'], summary: 'Mirrors GET https://openapi.basalam.com/v1/users/me', responses: { '200': { description: 'Authenticated user & vendor booth metadata' } } },
      },
      '/mock-basalam/v1/files': {
        post: { tags: ['Mock Basalam SalamAPI'], summary: 'Mirrors Step 1 of product upload: POST https://openapi.basalam.com/v1/files (file_type=product.photo)', responses: { '200': { description: 'Uploaded photo ID' } } },
      },
      '/mock-basalam/v1/vendors/{vendorId}/products': {
        get: { tags: ['Mock Basalam SalamAPI'], summary: 'Mirrors GET https://openapi.basalam.com/v1/vendors/{vendor_id}/products', responses: { '200': { description: 'Vendor products list' } } },
        post: { tags: ['Mock Basalam SalamAPI'], summary: 'Mirrors Step 2 of product upload: POST https://openapi.basalam.com/v1/vendors/{vendor_id}/products', responses: { '201': { description: 'Product created in Basalam booth' } } },
      },
      '/demo/reset': {
        post: { tags: ['Demo Workflow'], summary: 'Reset organization products, orders, listings, and Basalam connection to restart end-to-end onboarding flow from scratch', responses: { '200': { description: 'Reset completed' } } },
      },
      '/sync/jobs': {
        get: { tags: ['Sync'], summary: 'List synchronization jobs with status & provider filters', responses: { '200': { description: 'Sync jobs' } } },
      },
      '/sync/jobs/{id}': {
        get: { tags: ['Sync'], summary: 'Get sync job details and logs', responses: { '200': { description: 'Sync job' } } },
      },
      '/sync/jobs/{id}/retry': {
        post: { tags: ['Sync'], summary: 'Manually retry failed sync job', responses: { '200': { description: 'Retry executed' } } },
      },
      '/analytics/overview': {
        get: { tags: ['Analytics'], summary: 'Get revenue, order count, AOV, inventory health, and sync success rate', responses: { '200': { description: 'Analytics overview' } } },
      },
      '/analytics/products': {
        get: { tags: ['Analytics'], summary: 'Get product performance metrics', responses: { '200': { description: 'Product analytics' } } },
      },
      '/analytics/marketplaces': {
        get: { tags: ['Analytics'], summary: 'Get marketplace distribution metrics', responses: { '200': { description: 'Marketplace analytics' } } },
      },
      '/ai/generate-description': {
        post: { tags: ['AI'], summary: 'Generate product titles, descriptions, keywords, attributes, and audit in Demo or Live mode', responses: { '200': { description: 'Generated content' } } },
      },
      '/ai/optimize-product': {
        post: { tags: ['AI'], summary: 'Optimize existing product content for marketplaces', responses: { '200': { description: 'Optimization result' } } },
      },
      '/activity': {
        get: { tags: ['Activity'], summary: 'List organization audit/activity logs', responses: { '200': { description: 'Activity logs' } } },
      },
    },
  };
}
