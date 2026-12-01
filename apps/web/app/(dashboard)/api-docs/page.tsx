'use client';

import React, { useState, useEffect } from 'react';
import { FileCode2, Lock, Unlock, Play, Loader2 } from 'lucide-react';

export default function ApiDocsPage() {
  const [spec, setSpec] = useState<any>(null);
  const [testResult, setTestResult] = useState<{ path: string; status: number; body: any } | null>(null);
  const [testingPath, setTestingPath] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/openapi.json')
      .then((r) => r.json())
      .then(setSpec)
      .catch(() => {});
  }, []);

  const handleTryGet = async (path: string) => {
    const resolved = path.replace(/\{[^}]+\}/g, 'sample');
    setTestingPath(path);
    try {
      const res = await fetch(`/api${resolved}`);
      const body = await res.json().catch(() => ({}));
      setTestResult({ path, status: res.status, body });
    } finally {
      setTestingPath(null);
    }
  };

  if (!spec) {
    return <div className="h-64 rounded-2xl bg-card border border-border animate-pulse" />;
  }

  const entries = Object.entries(spec.paths || {}) as [string, Record<string, any>][];

  return (
    <div className="space-y-6 max-w-5xl mx-auto text-start pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-card border border-border rounded-2xl p-6">
        <div>
          <div className="flex items-center gap-2">
            <FileCode2 className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-black text-foreground">{spec.info.title}</h1>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-primary/15 text-primary border border-primary/30">
              v{spec.info.version}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1.5">{spec.info.description}</p>
        </div>

        <a
          href="/api/openapi.json"
          target="_blank"
          rel="noreferrer"
          className="h-10 px-4 rounded-xl border border-border bg-secondary hover:border-primary/40 text-xs font-mono font-bold inline-flex items-center"
        >
          GET /api/openapi.json
        </a>
      </div>

      {testResult && (
        <div className="bg-card border border-primary/40 rounded-2xl p-4 space-y-2" dir="ltr">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="font-bold text-primary">GET /api{testResult.path}</span>
            <span className={testResult.status < 400 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
              HTTP {testResult.status}
            </span>
          </div>
          <pre className="text-[11px] bg-secondary p-3 rounded-xl overflow-x-auto max-h-60 text-foreground">
            {JSON.stringify(testResult.body, null, 2)}
          </pre>
        </div>
      )}

      <div className="space-y-3" dir="ltr">
        {entries.map(([path, methods]) =>
          Object.entries(methods).map(([method, op]) => {
            const isPublic = Array.isArray(op.security) && op.security.length === 0;
            const methodColor =
              method === 'get'
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                : method === 'post'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : method === 'patch' || method === 'put'
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-rose-500/15 text-rose-300 border-rose-500/30';

            return (
              <div
                key={`${method}:${path}`}
                className="bg-card border border-border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <span className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-black uppercase border ${methodColor}`}>
                    {method}
                  </span>
                  <div>
                    <span className="font-mono text-xs font-bold text-foreground block">/api{path}</span>
                    <span className="text-[11px] text-muted-foreground">{op.summary}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-1 rounded bg-secondary border border-border text-muted-foreground">
                    {isPublic ? <Unlock className="w-3 h-3 text-emerald-400" /> : <Lock className="w-3 h-3 text-amber-400" />}
                    {isPublic ? 'Public' : 'Auth Cookie'}
                  </span>

                  {method === 'get' && !path.includes('{') && (
                    <button
                      type="button"
                      onClick={() => handleTryGet(path)}
                      disabled={testingPath === path}
                      className="px-3 py-1.5 rounded-lg bg-primary/15 text-primary border border-primary/30 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-primary hover:text-primary-foreground"
                    >
                      {testingPath === path ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                      Try
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
