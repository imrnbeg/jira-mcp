import { QUERY_CONFIG } from './coralogix-config.js';

export type CoralogixResult = {
  timestamp: string;
  severity: string;
  message: string;
  service: string;
};

export class CoralogixClient {
  private readonly apiKey: string;
  private readonly url: string;

  constructor(apiKey: string, url: string) {
    this.apiKey = apiKey;
    this.url = url;
  }

  async queryLogs(params: {
    subsystems: string[];
    filters: Array<{ filter: string }>;
    startTime: Date;
    endTime: Date;
    fetchImpl?: (input: any, init?: any) => Promise<any>;
  }): Promise<{ results: CoralogixResult[]; query: string; queryId: string | null; startTime: Date; endTime: Date } | { error: string }>{
    const { subsystems, filters, startTime, endTime } = params;
    const query = this.buildQuery(subsystems, filters);

    const payload = {
      query,
      metadata: {
        limit: QUERY_CONFIG.max_results,
        tier: QUERY_CONFIG.tier,
        syntax: QUERY_CONFIG.syntax,
        startDate: this.formatStart(startTime),
        endDate: this.formatEnd(endTime),
      },
    };

    const fetcher = params.fetchImpl ?? fetch;
    try {
      const resp = await fetcher(this.url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) {
        const text = await resp.text();
        return { error: `HTTP ${resp.status} ${resp.statusText}: ${text.slice(0, 200)}` };
      }
      const text = await resp.text();
      const { results, queryId } = this.parseNdjson(text);
      return { results, query: query, queryId, startTime, endTime };
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) };
    }
  }

  buildQuery(subsystems: string[], filters: Array<{ filter: string }>): string {
    const base = 'source logs';
    let q = base;
    if (subsystems && subsystems.length > 0) {
      if (subsystems.length > 1) {
        const disj = subsystems.map(s => `$l.subsystemname =='${s}'`).join(' || ');
        q += ` | filter (${disj})`;
      } else {
        q += ` | filter $l.subsystemname =='${subsystems[0]}'`;
      }
    }
    if (filters && filters.length > 0) {
      const limited = filters.slice(0, 3);
      for (const f of limited) {
        q += ` | filter ${f.filter}`;
      }
    }
    return q;
  }

  parseNdjson(text: string): { results: CoralogixResult[]; queryId: string | null } {
    const results: CoralogixResult[] = [];
    let queryId: string | null = null;
    const lines = text.split('\n');
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      try {
        const obj = JSON.parse(line);
        if (obj.queryId && queryId == null) {
          if (typeof obj.queryId === 'string') queryId = obj.queryId;
          else if (obj.queryId.queryId) queryId = obj.queryId.queryId;
        }
        if (obj.result && obj.result.results) {
          for (const entry of obj.result.results as any[]) {
            const parsed = this.extractLog(entry);
            if (parsed) results.push(parsed);
          }
        }
      } catch {
        // ignore non-JSON lines
      }
    }
    return { results, queryId };
  }

  extractLog(entry: any): CoralogixResult | null {
    const extracted: CoralogixResult = {
      timestamp: 'unknown',
      severity: 'unknown',
      message: 'No message found',
      service: 'unknown',
    };
    const metadata = Array.isArray(entry?.metadata) ? entry.metadata : [];
    for (const m of metadata) {
      if (m?.key === 'timestamp') extracted.timestamp = m.value;
      if (m?.key === 'severity') extracted.severity = m.value;
    }
    const labels = Array.isArray(entry?.labels) ? entry.labels : [];
    for (const l of labels) {
      if (l?.key === 'subsystemname') extracted.service = l.value;
    }
    let userData: any = entry?.userData;
    if (typeof userData === 'string') {
      try { userData = JSON.parse(userData); } catch { /* noop */ }
    }
    if (userData && typeof userData === 'object') {
      const lr = userData.logRecord_obj ?? {};
      if (lr && typeof lr === 'object' && typeof lr.body === 'string') {
        extracted.message = lr.body;
      }
    }
    return extracted.message !== 'No message found' ? extracted : null;
  }

  private formatStart(d: Date): string {
    // Example: 2025-09-04T12:00+05:30
    const pad = (n: number) => String(n).padStart(2, '0');
    const yyyy = d.getFullYear();
    const mm = pad(d.getMonth() + 1);
    const dd = pad(d.getDate());
    const HH = pad(d.getHours());
    const MM = pad(d.getMinutes());
    return `${yyyy}-${mm}-${dd}T${HH}:${MM}+05:30`;
  }

  private formatEnd(d: Date): string {
    // Example: 2025-09-04T12:00:00.000+05:30
    const pad = (n: number) => String(n).padStart(2, '0');
    const yyyy = d.getFullYear();
    const mm = pad(d.getMonth() + 1);
    const dd = pad(d.getDate());
    const HH = pad(d.getHours());
    const MM = pad(d.getMinutes());
    const SS = pad(d.getSeconds());
    const ms = String(d.getMilliseconds()).padStart(3, '0');
    return `${yyyy}-${mm}-${dd}T${HH}:${MM}:${SS}.${ms}+05:30`;
  }
}


