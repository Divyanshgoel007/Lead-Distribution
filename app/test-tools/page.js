"use client";

import { useState, useEffect } from "react";

export default function TestToolsPage() {
  const [providers, setProviders] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(true);

  // States for Database Reset
  const [resetting, setResetting] = useState(false);
  const [resetMsg, setResetMsg] = useState(null);

  // States for Webhook Simulation
  const [selectedProviderId, setSelectedProviderId] = useState("");
  const [webhookEventId, setWebhookEventId] = useState("");
  const [simulatingWebhook, setSimulatingWebhook] = useState(false);
  const [webhookLogs, setWebhookLogs] = useState([]);

  // States for Bulk Leads
  const [generatingLeads, setGeneratingLeads] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const [bulkError, setBulkError] = useState(null);

  // Fetch providers on mount to populate webhook target dropdown
  useEffect(() => {
    async function fetchProviders() {
      try {
        const res = await fetch("/api/providers");
        const data = await res.json();
        if (data.success) {
          setProviders(data.providers);
          if (data.providers.length > 0) {
            setSelectedProviderId(data.providers[0]._id);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingProviders(false);
      }
    }
    fetchProviders();
    generateFreshEventId();
  }, []);

  const generateFreshEventId = () => {
    const rand = Math.floor(100000 + Math.random() * 900000);
    setWebhookEventId(`evt_invoice_${rand}`);
  };

  // 1. Reset Database & Quotas
  const handleReset = async () => {
    if (!confirm("Are you sure you want to purge all leads, assignments, webhook events and reset quotas?")) {
      return;
    }
    setResetting(true);
    setResetMsg(null);

    try {
      const res = await fetch("/api/test/reset-quota", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setResetMsg({ type: "success", text: data.message });
        // Refresh local provider list
        const pRes = await fetch("/api/providers");
        const pData = await pRes.json();
        if (pData.success) {
          setProviders(pData.providers);
        }
      } else {
        setResetMsg({ type: "error", text: data.error || "Reset failed." });
      }
    } catch (err) {
      console.error(err);
      setResetMsg({ type: "error", text: "Failed to connect to the server." });
    } finally {
      setResetting(false);
    }
  };

  // 2. Simulate Idempotency Webhook (Triple Hit)
  const handleSimulateWebhook = async () => {
    if (!webhookEventId) {
      alert("Please enter a valid event ID.");
      return;
    }
    setSimulatingWebhook(true);
    setWebhookLogs([]);

    const payload = {
      eventId: webhookEventId,
      providerId: selectedProviderId || null,
    };

    // Prepare 3 parallel fetch requests with the exact same eventId
    const triggerWebhook = async (reqNum) => {
      try {
        const res = await fetch("/api/webhook/reset-quota", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        return {
          requestNumber: reqNum,
          status: res.status,
          success: data.success,
          message: data.message,
          alreadyProcessed: data.alreadyProcessed,
        };
      } catch (err) {
        return {
          requestNumber: reqNum,
          status: "Network Error",
          success: false,
          message: "Could not reach the webhook API.",
        };
      }
    };

    try {
      // Execute all 3 concurrent requests simultaneously!
      const results = await Promise.all([
        triggerWebhook(1),
        triggerWebhook(2),
        triggerWebhook(3),
      ]);

      setWebhookLogs(results);
    } catch (err) {
      console.error(err);
    } finally {
      setSimulatingWebhook(false);
    }
  };

  // 3. Generate 10 Leads Instantly
  const handleGenerateLeads = async () => {
    setGeneratingLeads(true);
    setBulkResult(null);
    setBulkError(null);

    try {
      const res = await fetch("/api/test/generate-leads", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setBulkResult(data);
      } else {
        setBulkError(data.error || "Bulk lead generation failed.");
      }
    } catch (err) {
      console.error(err);
      setBulkError("Failed to connect to the server.");
    } finally {
      setGeneratingLeads(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
          System Test Panel
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Tools to reset state, simulate webhook idempotency, and run concurrent stress tests on the lead allocation service.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Panel 1: Reset Database */}
        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="text-2xl mb-4">🔄</div>
            <h3 className="text-lg font-bold text-slate-100 mb-2">Reset Quotas & Database</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              Resets all 8 provider quotas to 0 and completely purges all leads, assignments, round-robin indices, and webhook events. Ideal for restarting tests from a clean slate.
            </p>
          </div>

          <div>
            {resetMsg && (
              <div
                className={`mb-4 rounded-xl p-3 text-xs border ${
                  resetMsg.type === "success"
                    ? "bg-emerald-950/80 border-emerald-500/30 text-emerald-200"
                    : "bg-red-950/80 border-red-500/30 text-red-200"
                }`}
              >
                {resetMsg.text}
              </div>
            )}

            <button
              onClick={handleReset}
              disabled={resetting}
              className="w-full rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:border-slate-700 text-slate-200 font-semibold py-3 px-4 text-xs cursor-pointer disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
            >
              {resetting ? "Resetting State..." : "Purge & Reset All"}
            </button>
          </div>
        </div>

        {/* Panel 2: Generate 10 Leads */}
        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="text-2xl mb-4">⚡</div>
            <h3 className="text-lg font-bold text-slate-100 mb-2">Generate 10 Parallel Leads</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              Fires 10 service request entries simultaneously, pushing their allocation routes in parallel. Demonstrates atomic database checks, quota protection, and fair round-robin scheduling.
            </p>
          </div>

          <div>
            <button
              onClick={handleGenerateLeads}
              disabled={generatingLeads}
              className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 text-slate-100 font-bold py-3 px-4 text-xs cursor-pointer disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
            >
              {generatingLeads ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Allocating Concurrently...
                </span>
              ) : (
                "Launch 10 Parallel Enquiries"
              )}
            </button>
          </div>
        </div>

        {/* Panel 3: Idempotent Webhook Simulator */}
        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="text-2xl mb-4">🛡️</div>
            <h3 className="text-lg font-bold text-slate-100 mb-2">Idempotent Webhook Hit</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              Simulate a webhook confirmation. Fires 3 concurrent POST requests with the same event ID to prove that database-level idempotency prevents duplicate quota resets.
            </p>

            <div className="space-y-3 mb-6">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Target Provider
                </label>
                {loadingProviders ? (
                  <div className="w-full rounded-lg bg-slate-950 border border-slate-900 p-2 text-xs text-slate-500">
                    Loading...
                  </div>
                ) : (
                  <select
                    value={selectedProviderId}
                    onChange={(e) => setSelectedProviderId(e.target.value)}
                    className="w-full rounded-lg bg-slate-950 border border-slate-900 p-2 text-xs text-slate-300 outline-none"
                  >
                    <option value="">Reset All Providers</option>
                    {providers.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Unique Event ID
                  </label>
                  <button
                    onClick={generateFreshEventId}
                    className="text-[10px] text-indigo-400 hover:text-indigo-300 cursor-pointer font-semibold"
                  >
                    Generate Fresh
                  </button>
                </div>
                <input
                  type="text"
                  value={webhookEventId}
                  onChange={(e) => setWebhookEventId(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-900 p-2 text-xs text-slate-300 font-mono outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <button
              onClick={handleSimulateWebhook}
              disabled={simulatingWebhook || loadingProviders}
              className="w-full rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:border-slate-700 text-slate-200 font-semibold py-3 px-4 text-xs cursor-pointer disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
            >
              {simulatingWebhook ? "Simulating Concurrent Webhook..." : "Fire Concurrent Webhook (x3)"}
            </button>
          </div>
        </div>

      </div>

      {/* Results / Logs Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Webhook Idempotency Logs */}
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            Idempotency Webhook Simulation Logs
          </h4>

          {webhookLogs.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs">
              No webhook simulation run yet. Click "Fire Concurrent Webhook" above to trigger.
            </div>
          ) : (
            <div className="space-y-3 font-mono text-xs">
              {webhookLogs.map((log) => {
                const isSuccess = log.success;
                const isIdempotentCached = log.alreadyProcessed;
                
                return (
                  <div
                    key={log.requestNumber}
                    className={`rounded-lg border p-3 ${
                      isIdempotentCached
                        ? "bg-amber-950/40 border-amber-900 text-amber-200"
                        : isSuccess
                        ? "bg-emerald-950/40 border-emerald-900 text-emerald-200"
                        : "bg-red-950/40 border-red-950 text-red-200"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5 font-bold">
                      <span>Request #{log.requestNumber}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-950 border border-slate-800">
                        HTTP {log.status}
                      </span>
                    </div>
                    <div>
                      Message: <span className="opacity-95">{log.message}</span>
                    </div>
                    {isIdempotentCached && (
                      <div className="mt-1.5 text-[10px] font-bold text-amber-400/90 flex items-center gap-1">
                        🛡️ Duplicate Blocked: Webhook was successfully processed in request #1.
                      </div>
                    )}
                    {!isIdempotentCached && isSuccess && (
                      <div className="mt-1.5 text-[10px] font-bold text-emerald-400/90 flex items-center gap-1">
                        ⚡ Success: Quota renewal applied and recorded in database.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bulk Leads Logs */}
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            Bulk Leads Simulation Results
          </h4>

          {bulkError && (
            <div className="rounded-lg bg-red-950/80 border border-red-900 p-3 text-xs text-red-200">
              ⚠️ {bulkError}
            </div>
          )}

          {!bulkResult ? (
            <div className="text-center py-12 text-slate-500 text-xs">
              No parallel lead generation run yet. Click "Launch 10 Parallel Enquiries" above.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-slate-950 p-2.5 border border-slate-900">
                  <div className="text-slate-500">Sent</div>
                  <div className="font-bold text-slate-300 mt-0.5">{bulkResult.summary.total}</div>
                </div>
                <div className="rounded-lg bg-emerald-950/40 p-2.5 border border-emerald-900">
                  <div className="text-emerald-500">Succeeded</div>
                  <div className="font-bold text-emerald-400 mt-0.5">{bulkResult.summary.succeededCount}</div>
                </div>
                <div className="rounded-lg bg-red-950/40 p-2.5 border border-red-950">
                  <div className="text-red-400">Failed</div>
                  <div className="font-bold text-red-400 mt-0.5">{bulkResult.summary.failedCount}</div>
                </div>
              </div>

              {/* Assignments list */}
              <div className="max-h-[300px] overflow-y-auto pr-1 space-y-2.5 font-mono text-xs">
                {bulkResult.succeeded.map((lead, idx) => (
                  <div key={idx} className="rounded-lg bg-slate-900/40 border border-slate-800 p-3">
                    <div className="flex items-center justify-between mb-1.5 font-bold text-slate-200">
                      <span>👤 {lead.customerName}</span>
                      <span className="text-[10px] text-indigo-400 font-semibold">{lead.service}</span>
                    </div>
                    <div className="text-slate-400 text-[11px]">
                      Assigned: {lead.assignedProviders.join(", ")}
                    </div>
                  </div>
                ))}

                {bulkResult.failed.map((fail, idx) => (
                  <div key={idx} className="rounded-lg bg-red-950/30 border border-red-950/50 p-3">
                    <div className="font-bold text-red-300 mb-1">
                      👤 {fail.customerName} (Allocation Failed)
                    </div>
                    <div className="text-red-400/90 text-[10px] leading-relaxed">
                      Reason: {fail.error}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
