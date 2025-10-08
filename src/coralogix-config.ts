// Coralogix configuration and patterns translated from the provided Python module

export type IdentifierPattern = {
  pattern: RegExp;
  priority: number;
  filterTemplate: string | null;
  validation: (value: string) => boolean;
  displayName: string;
};

export const IDENTIFIER_PATTERNS: Record<string, IdentifierPattern> = {
  upstox_id: {
    pattern: /upstoxId\s*[-:=]\s*(\d+)/i,
    priority: 4,
    filterTemplate: "$d ~~ '{value}'",
    validation: (x: string) => /^\d{11,}$/.test(x),
    displayName: 'UpstoxId',
  },
  ucc: {
    pattern: /UCC\s*[-:]\s*([A-Z0-9]{6,})/,
    priority: 1,
    filterTemplate: "$d ~~ '{value}'",
    validation: (x: string) => /^[A-Z0-9]{6}$/.test(x),
    displayName: 'UCC',
  },
  order_id: {
    pattern: /(GTT-[A-Z0-9]+|ORD-[A-Z0-9]+|ORDER-[A-Z0-9]+)/,
    priority: 2,
    filterTemplate: "$d ~~ '{value}'",
    validation: (x: string) => x.includes('GTT-') || x.includes('ORD-') || x.includes('ORDER-'),
    displayName: 'Order ID',
  },
  instrument: {
    pattern: /\b([A-Z]{3,}\s*(?:FUT|CE|PE)|(?:BANKNIFTY|NIFTY|SENSEX)[A-Z0-9]*)\b/,
    priority: 3,
    filterTemplate: "$d ~~ '{value}'",
    validation: (x: string) => {
      const upper = x.toUpperCase();
      if (/(FUT|CE|PE|BANKNIFTY|NIFTY|SENSEX)/.test(upper)) return true;
      const cleaned = x.replace(/\s+/g, '');
      if (cleaned.length < 3 || /[^A-Za-z]/.test(cleaned)) return false;
      const common = ['cancel','order','stock','fund','please','the','and','for','error','failed'];
      return !common.some(w => upper.toLowerCase().includes(w));
    },
    displayName: 'Instrument/Symbol',
  },
  scrip_symbol: {
    pattern: /[Ss]crip(?:\s+name)?\s*[-:]?\s*([A-Z][A-Z0-9]{2,}(?:\s+(?:FUT|CE|PE|EQ))?)/,
    priority: 3,
    filterTemplate: "$d ~~ '{value}'",
    validation: (x: string) => {
      const cleaned = x.replace(/\s+/g, '');
      if (!/^[A-Za-z0-9]+$/.test(cleaned) || cleaned.length < 3) return false;
      const banned = ['AND','OR','THE','FOR','WITH','FROM','PRICE','BELOW','ABOVE'];
      return !banned.some(w => x.toUpperCase().includes(w));
    },
    displayName: 'Scrip',
  },
  request_id: {
    pattern: /(?:requestId|trkId)\s*[-:=]\s*([a-zA-Z0-9\-]{20,})/,
    priority: 5,
    filterTemplate: "$d ~~ '{value}'",
    validation: (x: string) => x.length >= 20,
    displayName: 'Request ID',
  },
  date: {
    pattern: /(\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{4})/,
    priority: 6,
    filterTemplate: null,
    validation: () => true,
    displayName: 'Date',
  },
  ticket_id: {
    pattern: /[Tt]icket\s+id\s*[-:]\s*(\d+)/,
    priority: 999,
    filterTemplate: null,
    validation: () => false,
    displayName: 'Ticket ID (Ignored)',
  },
};

export const SERVICE_KEYWORD_MAPPINGS: Record<string, {
  keywords: string[];
  servicePatterns: string[];
  scoreBoost: number;
}> = {
  order: {
    keywords: ['order','trading','buy','sell','trade','execution'],
    servicePatterns: ['order-api-service','order-management-service','common-order-service'],
    scoreBoost: 8,
  },
  gtt: {
    keywords: ['gtt','good till triggered','conditional order','trigger'],
    servicePatterns: ['gtt-order-service','gtt-evaluator-engine'],
    scoreBoost: 15,
  },
  portfolio: {
    keywords: ['portfolio','holdings','position','pnl'],
    servicePatterns: ['portfolio-streamer','portfolio-updates-publisher','holding-api-service','position-api-service'],
    scoreBoost: 8,
  },
  payment: {
    keywords: ['payment','payin','payout','deposit','withdrawal','upi','mandate','fund','funds','insufficient','debit','credit','wallet','bank account'],
    servicePatterns: ['payin-service','payout-service','payments-mandate-service','fund-transfer-service','wallet-service'],
    scoreBoost: 10,
  },
  mutual_fund: {
    keywords: ['mutual fund','mf','sip','redemption','stock sip','sip order','systematic investment'],
    servicePatterns: ['mutual-funds-java-service','mf-order-proxy-service','mf-holdings-api','mf-portfolio-service','sip-order-service','sip-executor-service'],
    scoreBoost: 12,
  },
  authentication: {
    keywords: ['login','auth','otp','token','session'],
    servicePatterns: ['login-service','login-validator','otp-service'],
    scoreBoost: 8,
  },
  market_data: {
    keywords: ['market data','feed','quote','price','depth'],
    servicePatterns: ['market-data-feeder-v2','instrument-service','tbt-market-depth-service'],
    scoreBoost: 8,
  },
  notification: {
    keywords: ['notification','alert','push','email','sms'],
    servicePatterns: ['notification-gateway','notification-proxy','email-sms-sender'],
    scoreBoost: 8,
  },
};

export const LOG_EXTRACTION_PATTERNS = {
  error_message: [
    /(?:message|error|reason)[=:]\s*([^,\|\)]+)/,
    /message="([^"]+)"/,
    /message='([^']+)'/,
  ],
  identifiers: {
    upstoxId: /upstoxId[:\s=]+([0-9]+)/i,
    UCC: /(?:UCC|ucc)[:\s=]+([A-Z0-9]{6,})/,
    itemId: /itemId[:\s=]+([a-zA-Z0-9]+)/,
    orderId: /orderId[:\s=]+([A-Z0-9]+)/,
    scrip: /scrip[:\s=]+([A-Z0-9\s]+)/,
    requestId: /requestId[:\s=]+([a-f0-9\-]+)/,
  },
  status: [
    /(?:status|result)[=:]\s*([^,\|\)]+)/,
    /success[=:]\s*(true|false)/,
  ],
};

export const DATE_FORMATS = [
  '%d/%m/%Y',
  '%d-%m-%Y',
  '%d.%m.%Y',
  '%Y-%m-%d',
  '%d %b %Y',
  '%d %B %Y',
  '%dst %B %Y',
  '%dnd %B %Y',
  '%drd %B %Y',
  '%dth %B %Y',
];

export const SEARCH_WINDOW_CONFIG = {
  default_hours_back: 168,
  max_hours_back: 168,
  date_based_window: {
    days_before: 4,
    days_after: 3,
  },
};

export const QUERY_CONFIG = {
  max_filters: 4,
  max_results: 10000,
  tier: 'TIER_ARCHIVE',
  syntax: 'QUERY_SYNTAX_DATAPRIME',
  max_subsystems: 6,
  relevance_threshold: 0.5,
};

export const AI_CONFIG = {
  max_logs_for_analysis: 20,
  max_log_snippet_length: 300,
  temperature: 0.3,
  max_tokens: 2000,
};

export const IGNORE_TERMS = [
  'ticket','service','above','condition','customer','issue','placed','error','failed','problem',
];

// Canonical list of known subsystems (provided reference)
export const KNOWN_SUBSYSTEMS: string[] = [
  "HTTPRequests",
  "account-creation-service",
  "account-management-service",
  "account-opening-service",
  "api-orchestrator-service",
  "back-office-import-service",
  "back-office-regulatory-report-service",
  "back-office-report-service",
  "back-office-service",
  "brokerage-margin-calculator-service",
  "ca-portfolio-api-service",
  "campaign-service",
  "common-order-service",
  "comne-proxy-service",
  "content-proxy-service",
  "corporate-actions-service",
  "cos-evaluator",
  "documents-processing-service",
  "edis-cdsl-service",
  "email-sms-sender",
  "fixed-deposit-service",
  "fno-tools-service",
  "gbsec-service",
  "gtt-evaluator-engine",
  "gtt-order-service",
  "historical-portfolio-service",
  "holding-api-service",
  "holdings-consumer",
  "instrument-service",
  "insurance-service",
  "ipo-nextgen-service",
  "istio-ext-auth-service",
  "jomne-proxy-router",
  "jspan-margin-calculator-service",
  "limit-service",
  "login-service",
  "login-validator",
  "market-data-feeder-v2",
  "mf-holdings-api",
  "mf-order-proxy-service",
  "mf-portfolio-service",
  "mongodb-atlas",
  "mtm-evaluator-service",
  "mutual-funds-java-service",
  "notification-center",
  "notification-gateway",
  "notification-proxy",
  "nps-service",
  "nudge-engine-service",
  "onboarding-dashboard-service",
  "onboarding-service",
  "option-analytics-calculator",
  "option-analytics-feeder",
  "option-analytics-tool",
  "options-strategy-engine",
  "order-api-service",
  "order-management-service",
  "orderbook-api-service",
  "orderbook-consumer",
  "orderbook-consumer-v2",
  "orderbook-history",
  "origin-backend",
  "otp-service",
  "payin-service",
  "payments-mandate-service",
  "payout-service",
  "portfolio-graph-consumer",
  "portfolio-notifications-service",
  "portfolio-streamer",
  "portfolio-updates-publisher",
  "position-api-service",
  "position-consumer",
  "post-trade-reports",
  "profile-service",
  "risk-evaluator-service",
  "risk-validator-service",
  "scrip-details-fundamentals",
  "search-service",
  "sip-order-service",
  "sip-executor-service",
  "social-reaction-service",
  "sridb-oms-service",
  "tbt-market-depth-service",
  "tracking-proxy",
  "trade-trail-consumer",
  "tradebook-consumer",
  "udapi-gateway-service",
  "udapi-order-update-listener",
  "ui-commodity-pages",
  "ui-pro-trading-view",
  "ui-pro-webpages",
  "ui-upstox-ipo",
  "up-assist-service",
  "uplearn-service",
  "upstox-genai-platform",
  "upstox-strapi-cms-v2",
  "upstox-website-prod",
  "user-settings-service",
  "watchlist-service",
  "wealth-tracker-service",
  "widget-management-service",
];

export function getIdentifierByPriority(): Array<[string, IdentifierPattern]> {
  return Object.entries(IDENTIFIER_PATTERNS).sort((a, b) => a[1].priority - b[1].priority);
}

export function getServicePatternsForKeyword(keyword: string): string[] {
  const lower = keyword.toLowerCase();
  const patterns = new Set<string>();
  Object.values(SERVICE_KEYWORD_MAPPINGS).forEach(cfg => {
    if (cfg.keywords.some(k => lower.includes(k))) {
      cfg.servicePatterns.forEach(p => patterns.add(p));
    }
  });
  return Array.from(patterns);
}

