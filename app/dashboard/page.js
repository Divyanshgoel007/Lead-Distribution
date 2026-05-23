"use client";

import { useState, useEffect } from "react";

export default function DashboardPage() {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [selectedProviderId, setSelectedProviderId] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Poll database every 3 seconds for real-time updates
  useEffect(() => {
    async function fetchDashboardData() {
      try {
        const res = await fetch("/api/providers");
        const data = await res.json();
        if (data.success) {
          setProviders(data.providers);
          setLastUpdated(new Date().toLocaleTimeString());
          setErrorMsg(null);
        } else {
          setErrorMsg(data.error || "Failed to load dashboard data.");
        }
      } catch (err) {
        console.error("Dashboard poll failed:", err);
        setErrorMsg("Failed to connect to the backend server.");
      } finally {
        setLoading(false);
      }
    }

    // Initial fetch
    fetchDashboardData();

    // Setup 3s polling interval
    const interval = setInterval(fetchDashboardData, 3000);

    return () => clearInterval(interval);
  }, []);

  // Calculate high-level stats across all providers
  const totalLeadsAssigned = providers.reduce((acc, p) => acc + p.assignedLeadsCount, 0);
  
  // Aggregate all unique assignments across all providers for a global feed
  const allAssignmentsMap = new Map();
  providers.forEach((p) => {
    p.assignedLeads.forEach((lead) => {
      if (!allAssignmentsMap.has(lead.leadId)) {
        allAssignmentsMap.set(lead.leadId, {
          leadId: lead.leadId,
          customerName: lead.customerName,
          phone: lead.phone,
          city: lead.city,
          serviceName: lead.serviceName,
          description: lead.description,
          assignedAt: lead.assignedAt,
          providers: [p.name],
        });
      } else {
        const existing = allAssignmentsMap.get(lead.leadId);
        if (!existing.providers.includes(p.name)) {
          existing.providers.push(p.name);
        }
      }
    });
  });

  const allAssignments = Array.from(allAssignmentsMap.values()).sort(
    (a, b) => new Date(b.assignedAt) - new Date(a.assignedAt)
  );

  // Filtered assignments based on selected provider card
  const getDisplayAssignments = () => {
    if (!selectedProviderId) return allAssignments;
    
    // If a provider is selected, return only their assignments
    const selectedProvider = providers.find((p) => p._id === selectedProviderId);
    if (!selectedProvider) return [];

    return selectedProvider.assignedLeads.map((lead) => ({
      ...lead,
      providers: [selectedProvider.name],
    })).sort((a, b) => new Date(b.assignedAt) - new Date(a.assignedAt));
  };

  const displayAssignments = getDisplayAssignments();
  const selectedProvider = providers.find((p) => p._id === selectedProviderId);

  return (
    <div className="space-y-8">
      {/* Dashboard Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            Lead Distribution Dashboard
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Real-time tracking of provider quotas, allocation fairness, and lead distributions.
          </p>
        </div>

        {/* Live Sync Badge */}
        <div className="inline-flex items-center gap-2 self-start rounded-full bg-slate-900 px-4 py-2 border border-slate-800 text-xs font-medium">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <span className="text-slate-400">
            Live Syncing {lastUpdated && <span className="text-slate-500 font-mono">({lastUpdated})</span>}
          </span>
        </div>
      </div>

      {loading && providers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500 animate-pulse">
          <svg className="animate-spin h-10 w-10 text-indigo-500 mb-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Connecting to database models and retrieving state...
        </div>
      ) : (
        <>
          {errorMsg && (
            <div className="rounded-xl bg-red-950/80 p-4 border border-red-500/30 text-red-200 text-sm">
              ⚠️ {errorMsg}
            </div>
          )}

          {/* Quick Metrics Header */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass-panel rounded-xl p-4">
              <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Total Providers</div>
              <div className="mt-2 text-2xl font-black text-slate-100">{providers.length}</div>
            </div>
            <div className="glass-panel rounded-xl p-4">
              <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Active Providers</div>
              <div className="mt-2 text-2xl font-black text-emerald-400">
                {providers.filter((p) => p.active).length}
              </div>
            </div>
            <div className="glass-panel rounded-xl p-4">
              <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Total Allocations</div>
              <div className="mt-2 text-2xl font-black text-indigo-400">{totalLeadsAssigned}</div>
            </div>
            <div className="glass-panel rounded-xl p-4">
              <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Unique Leads Logs</div>
              <div className="mt-2 text-2xl font-black text-slate-100">{allAssignments.length}</div>
            </div>
          </div>

          {/* Core Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Provider List (8 Providers) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-200">Service Providers</h3>
                {selectedProviderId && (
                  <button
                    onClick={() => setSelectedProviderId(null)}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
                  >
                    Clear Filter
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                {providers.map((p) => {
                  const isSelected = selectedProviderId === p._id;
                  const remainingQuota = Math.max(0, p.monthlyQuota - p.usedQuota);
                  const percentage = Math.min(100, (p.usedQuota / p.monthlyQuota) * 100);

                  return (
                    <div
                      key={p._id}
                      onClick={() => setSelectedProviderId(isSelected ? null : p._id)}
                      className={`glass-panel rounded-xl p-4 text-left cursor-pointer transition select-none ${
                        isSelected
                          ? "border-indigo-500 ring-1 ring-indigo-500 bg-slate-900/90"
                          : "hover:border-slate-700 hover:bg-slate-900/40"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-bold text-slate-100 flex items-center gap-1.5">
                          {p.name}
                          {!p.active && (
                            <span className="rounded bg-red-950/80 px-1.5 py-0.5 text-[10px] font-bold text-red-400 border border-red-900">
                              Inactive
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-mono text-slate-400">
                          {p.usedQuota}/{p.monthlyQuota} Quota
                        </span>
                      </div>

                      {/* Quota Progress Bar */}
                      <div className="w-full bg-slate-950 rounded-full h-2 mb-3 border border-slate-900">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            percentage >= 100
                              ? "bg-red-500"
                              : percentage >= 80
                              ? "bg-amber-500"
                              : "bg-indigo-500"
                          }`}
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Remaining: <b className="text-slate-300">{remainingQuota}</b></span>
                        <span>Assignments: <b className="text-indigo-400">{p.assignedLeadsCount}</b></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Leads Assignments List */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-200">
                  {selectedProvider
                    ? `Lead Assignments for "${selectedProvider.name}"`
                    : "All Recent Lead Assignments"}
                </h3>
                <span className="text-xs text-slate-500 font-semibold font-mono bg-slate-950 px-2 py-1 rounded border border-slate-900">
                  Showing {displayAssignments.length} items
                </span>
              </div>

              {displayAssignments.length === 0 ? (
                <div className="glass-panel rounded-xl p-12 text-center text-slate-500">
                  <div className="text-3xl mb-2">📁</div>
                  <h4 className="font-bold text-slate-400">No Lead Assignments Found</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                    {selectedProvider
                      ? "This provider has not been assigned any leads yet or their quota is fully unused."
                      : "Submit an enquiry request to trigger the distribution engine."}
                  </p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[640px] overflow-y-auto pr-1">
                  {displayAssignments.map((lead) => (
                    <div key={lead.assignmentId || lead.leadId} className="glass-panel rounded-xl p-5 hover:border-slate-700 transition">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-3">
                        <div>
                          <div className="font-bold text-slate-200 text-base">{lead.customerName}</div>
                          <div className="text-xs text-slate-500 font-mono mt-0.5">
                            📞 {lead.phone} | 📍 {lead.city}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className="rounded bg-indigo-950 px-2.5 py-0.5 text-xs font-semibold text-indigo-300 border border-indigo-800">
                            {lead.serviceName}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {new Date(lead.assignedAt).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {lead.description && (
                        <p className="text-xs text-slate-400 mb-4 leading-relaxed bg-slate-950/50 p-2.5 rounded border border-slate-900">
                          {lead.description}
                        </p>
                      )}

                      {/* Display assigned providers for this lead */}
                      <div>
                        <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1.5">
                          Assigned Providers (Total 3)
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {lead.providers?.map((name) => (
                            <span
                              key={name}
                              className={`text-xs px-2.5 py-1 rounded-md font-bold border transition ${
                                name === selectedProvider?.name
                                  ? "bg-indigo-600 border-indigo-500 text-slate-100"
                                  : "bg-slate-900 border-slate-800 text-slate-300"
                              }`}
                            >
                              👤 {name}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </>
      )}
    </div>
  );
}
