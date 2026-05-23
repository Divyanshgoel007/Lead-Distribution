export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center py-12 lg:py-20 text-center">
      {/* Hero Badge */}
      <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-950/80 px-3 py-1 text-sm font-semibold text-indigo-300 border border-indigo-800/80 mb-6">
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse"></span>
        Production-Ready Engine
      </span>

      {/* Hero Title */}
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent max-w-3xl leading-none">
        High-Concurrency Lead Distribution System
      </h1>

      {/* Hero Description */}
      <p className="mt-6 text-lg text-slate-400 max-w-2xl leading-relaxed">
        An enterprise-grade, fair, and idempotent lead allocation engine. Distributes incoming customer requests to exactly three active, quota-carrying providers using persistent round-robin scheduling.
      </p>

      {/* Feature Cards Grid */}
      <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-3 max-w-6xl w-full">
        {/* Dashboard Card */}
        <a
          href="/dashboard"
          className="group relative flex flex-col rounded-2xl glass-panel p-8 text-left hover:border-indigo-500/50 hover:bg-slate-900/90 transition duration-300"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-950 text-indigo-400 border border-indigo-800/50 group-hover:scale-110 transition duration-300">
            📊
          </div>
          <h3 className="mt-6 text-xl font-bold text-slate-100 group-hover:text-indigo-400 transition">
            Provider Dashboard
          </h3>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Monitor all 8 service providers in real time. Inspect remaining quotas, active statuses, and detailed lists of lead assignments.
          </p>
          <div className="mt-6 flex items-center gap-1 text-sm font-semibold text-indigo-400 group-hover:text-indigo-300">
            Open Dashboard <span>→</span>
          </div>
        </a>

        {/* Form Card */}
        <a
          href="/request-service"
          className="group relative flex flex-col rounded-2xl glass-panel p-8 text-left hover:border-indigo-500/50 hover:bg-slate-900/90 transition duration-300"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-950 text-indigo-400 border border-indigo-800/50 group-hover:scale-110 transition duration-300">
            📝
          </div>
          <h3 className="mt-6 text-xl font-bold text-slate-100 group-hover:text-indigo-400 transition">
            Request Service
          </h3>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Submit new customer enquiries. Triggers the automatic allocation process to dynamically matching providers using transactional logic.
          </p>
          <div className="mt-6 flex items-center gap-1 text-sm font-semibold text-indigo-400 group-hover:text-indigo-300">
            Submit Enquiry <span>→</span>
          </div>
        </a>

        {/* Test Tools Card */}
        <a
          href="/test-tools"
          className="group relative flex flex-col rounded-2xl glass-panel p-8 text-left hover:border-indigo-500/50 hover:bg-slate-900/90 transition duration-300"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-950 text-indigo-400 border border-indigo-800/50 group-hover:scale-110 transition duration-300">
            🛠️
          </div>
          <h3 className="mt-6 text-xl font-bold text-slate-100 group-hover:text-indigo-400 transition">
            Developer Test Tools
          </h3>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Stress test the system. Generate 10 concurrent requests to prove race-condition safety, reset quotas, and simulate payment gateway webhooks.
          </p>
          <div className="mt-6 flex items-center gap-1 text-sm font-semibold text-indigo-400 group-hover:text-indigo-300">
            Run Stress Tests <span>→</span>
          </div>
        </a>
      </div>

      {/* Tech Specifications */}
      <div className="mt-20 border-t border-slate-900 pt-8 w-full max-w-4xl">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Core Engine Specifications
        </h4>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 text-left">
          <div className="rounded-xl bg-slate-900/40 p-4 border border-slate-900">
            <div className="text-xs text-slate-500 font-medium">Auto-Assignment</div>
            <div className="mt-1 text-sm font-bold text-slate-200">Exactly 3 Providers</div>
          </div>
          <div className="rounded-xl bg-slate-900/40 p-4 border border-slate-900">
            <div className="text-xs text-slate-500 font-medium">Race-Safety</div>
            <div className="mt-1 text-sm font-bold text-slate-200">Atomic Increments</div>
          </div>
          <div className="rounded-xl bg-slate-900/40 p-4 border border-slate-900">
            <div className="text-xs text-slate-500 font-medium">Idempotency</div>
            <div className="mt-1 text-sm font-bold text-slate-200">Unique Webhook Check</div>
          </div>
          <div className="rounded-xl bg-slate-900/40 p-4 border border-slate-900">
            <div className="text-xs text-slate-500 font-medium">Fairness</div>
            <div className="mt-1 text-sm font-bold text-slate-200">Persistent Round-Robin</div>
          </div>
        </div>
      </div>
    </div>
  );
}
