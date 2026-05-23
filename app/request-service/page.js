"use client";

import { useState, useEffect } from "react";

export default function RequestServicePage() {
  // Form State
  const [formData, setFormData] = useState({
    customerName: "",
    phone: "",
    city: "",
    serviceId: "",
    description: "",
  });

  // Services dropdown state
  const [services, setServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);

  // Submit states
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  // Fetch services on mount
  useEffect(() => {
    async function fetchServices() {
      try {
        const res = await fetch("/api/services");
        const data = await res.json();
        if (data.success) {
          setServices(data.services);
          // Auto-select first service if available
          if (data.services.length > 0) {
            setFormData((prev) => ({ ...prev, serviceId: data.services[0]._id }));
          }
        } else {
          setErrorMsg("Failed to load services. Please check database connection.");
        }
      } catch (err) {
        console.error(err);
        setErrorMsg("Failed to fetch services from the API.");
      } finally {
        setServicesLoading(false);
      }
    }
    fetchServices();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessData(null);

    // Basic validation
    if (!formData.customerName || !formData.phone || !formData.city || !formData.serviceId) {
      setErrorMsg("Please fill in all required fields.");
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (data.success) {
        setSuccessData(data);
        // Clear form
        setFormData({
          customerName: "",
          phone: "",
          city: "",
          serviceId: services[0]?._id || "",
          description: "",
        });
      } else {
        setErrorMsg(data.error || "An error occurred while creating lead.");
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to connect to the server.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-4">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
          Submit Service Enquiry
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Request a service and get connected with three of our top active, qualified professionals instantly.
        </p>
      </div>

      <div className="glass-panel rounded-2xl p-6 sm:p-8">
        {/* Success Alert */}
        {successData && (
          <div className="mb-6 rounded-xl bg-indigo-950/80 p-5 border border-indigo-500/30 text-indigo-200">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">✅</span>
              <h4 className="font-bold text-lg text-indigo-100">Enquiry Allocated Successfully!</h4>
            </div>
            <p className="text-sm text-indigo-300/90 mb-4">
              Your request was logged and assigned in a concurrency-safe round-robin sequence to exactly 3 matching providers:
            </p>
            <div className="grid grid-cols-3 gap-3">
              {successData.assignedProviders?.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg bg-indigo-900/40 border border-indigo-700/50 p-3 text-center text-sm font-bold text-indigo-200"
                >
                  👤 {p.name}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div className="mb-6 rounded-xl bg-red-950/80 p-4 border border-red-500/30 text-red-200 flex items-start gap-3 text-sm">
            <span className="text-base mt-0.5">⚠️</span>
            <div>
              <h5 className="font-bold text-red-100 mb-1">Assignment Failed</h5>
              <p>{errorMsg}</p>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Customer Name */}
            <div>
              <label htmlFor="customerName" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Full Name <span className="text-indigo-400">*</span>
              </label>
              <input
                type="text"
                name="customerName"
                id="customerName"
                value={formData.customerName}
                onChange={handleChange}
                placeholder="e.g. John Doe"
                required
                className="w-full rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 p-3 text-sm text-slate-100 outline-none transition"
              />
            </div>

            {/* Phone Number */}
            <div>
              <label htmlFor="phone" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Phone Number <span className="text-indigo-400">*</span>
              </label>
              <input
                type="tel"
                name="phone"
                id="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="e.g. +1555123456"
                required
                className="w-full rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 p-3 text-sm text-slate-100 outline-none transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* City */}
            <div>
              <label htmlFor="city" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                City <span className="text-indigo-400">*</span>
              </label>
              <input
                type="text"
                name="city"
                id="city"
                value={formData.city}
                onChange={handleChange}
                placeholder="e.g. New York"
                required
                className="w-full rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 p-3 text-sm text-slate-100 outline-none transition"
              />
            </div>

            {/* Service Dropdown */}
            <div>
              <label htmlFor="serviceId" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Service Type <span className="text-indigo-400">*</span>
              </label>
              {servicesLoading ? (
                <div className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-500 animate-pulse">
                  Loading services...
                </div>
              ) : (
                <select
                  name="serviceId"
                  id="serviceId"
                  value={formData.serviceId}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 p-3 text-sm text-slate-100 outline-none transition cursor-pointer"
                >
                  {services.map((service) => (
                    <option key={service._id} value={service._id}>
                      {service.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Description / Job Requirements
            </label>
            <textarea
              name="description"
              id="description"
              rows={4}
              value={formData.description}
              onChange={handleChange}
              placeholder="Provide a summary of what you need..."
              className="w-full rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 p-3 text-sm text-slate-100 outline-none transition resize-none"
            ></textarea>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting || servicesLoading}
            className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800/40 text-slate-100 font-bold py-4 px-6 text-sm transition shadow-lg shadow-indigo-600/20 cursor-pointer disabled:cursor-not-allowed hover:-translate-y-0.5 active:translate-y-0 disabled:transform-none"
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Processing Atomic Assignment...
              </span>
            ) : (
              "Submit & Allocate Instantly"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
