import dbConnect from "@/lib/db";
import Provider from "@/lib/models/Provider";
import Lead from "@/lib/models/Lead";
import LeadAssignment from "@/lib/models/LeadAssignment";
import AllocationState from "@/lib/models/AllocationState";

/**
 * Assigns exactly 3 providers to a lead based on:
 * 1. Service rules (mandatory providers first)
 * 2. Persistent round-robin allocation for remaining slots
 * 3. Respecting active status and monthly quota
 * 4. Concurrency safety using atomic updates with rollback
 * 
 * @param {string} leadId - The ID of the lead to allocate
 * @returns {Promise<Array>} - The assigned provider documents
 */
export async function allocateLead(leadId) {
  await dbConnect();

  // 1. Fetch Lead and populate Service details
  const lead = await Lead.findById(leadId).populate("serviceId");
  if (!lead) {
    throw new Error("Lead not found");
  }

  const service = lead.serviceId;
  if (!service) {
    throw new Error("Service not associated with lead");
  }

  const serviceName = service.name;

  // Define mandatory providers and round-robin pools based on Service Name
  let mandatoryNames = [];
  let poolNames = [];

  if (serviceName === "Service 1") {
    mandatoryNames = ["Provider 1"];
    poolNames = ["Provider 2", "Provider 3", "Provider 4"];
  } else if (serviceName === "Service 2") {
    mandatoryNames = ["Provider 5"];
    poolNames = ["Provider 6", "Provider 7", "Provider 8"];
  } else if (serviceName === "Service 3") {
    mandatoryNames = ["Provider 1", "Provider 4"];
    poolNames = ["Provider 2", "Provider 3", "Provider 5", "Provider 6", "Provider 7", "Provider 8"];
  } else {
    throw new Error(`Unknown service name: ${serviceName}`);
  }

  const assignedProviders = [];
  const reservedProviders = [];
  const assignedIds = new Set();

  try {
    // 2. Fetch all providers in mandatory or pool lists to have their documents
    const allProviders = await Provider.find({
      name: { $in: [...mandatoryNames, ...poolNames] },
      active: true,
    });

    const providerMap = new Map(allProviders.map(p => [p.name, p]));

    // 3. Process Mandatory Providers first
    for (const name of mandatoryNames) {
      const provider = providerMap.get(name);
      if (provider && provider.active) {
        // Atomic conditional increment: check that usedQuota < monthlyQuota
        const updated = await Provider.findOneAndUpdate(
          {
            _id: provider._id,
            active: true,
            $expr: { $lt: ["$usedQuota", "$monthlyQuota"] }
          },
          { $inc: { usedQuota: 1 } },
          { new: true }
        );

        if (updated) {
          assignedProviders.push(updated);
          reservedProviders.push(updated);
          assignedIds.add(updated._id.toString());

          // Stop if we have reached exactly 3 providers
          if (assignedProviders.length === 3) {
            break;
          }
        }
      }
    }

    // 4. Fill remaining slots using persistent round-robin
    if (assignedProviders.length < 3) {
      const slotsNeeded = 3 - assignedProviders.length;

      // Get pool providers and sort alphabetically by name for consistent order across restarts
      const poolProviders = poolNames
        .map(name => providerMap.get(name))
        .filter(p => p && p.active && !assignedIds.has(p._id.toString()))
        .sort((a, b) => a.name.localeCompare(b.name));

      const poolLength = poolProviders.length;

      if (poolLength > 0) {
        // Fetch or create round-robin AllocationState for this service
        let state = await AllocationState.findOne({ serviceId: service._id });
        if (!state) {
          state = await AllocationState.create({
            serviceId: service._id,
            lastAssignedIndex: -1
          });
        }

        let currentIndex = state.lastAssignedIndex;
        let successfulAllocations = 0;

        // We can scan the pool at most once to prevent infinite loops
        for (let attempts = 0; attempts < poolLength; attempts++) {
          if (successfulAllocations >= slotsNeeded) {
            break;
          }

          // Advance round-robin index
          currentIndex = (currentIndex + 1) % poolLength;
          const candidate = poolProviders[currentIndex];

          // Try to atomically reserve quota for this candidate
          const updatedCandidate = await Provider.findOneAndUpdate(
            {
              _id: candidate._id,
              active: true,
              $expr: { $lt: ["$usedQuota", "$monthlyQuota"] }
            },
            { $inc: { usedQuota: 1 } },
            { new: true }
          );

          if (updatedCandidate) {
            assignedProviders.push(updatedCandidate);
            reservedProviders.push(updatedCandidate);
            assignedIds.add(updatedCandidate._id.toString());
            successfulAllocations++;
            
            // Persist the last assigned index in memory so we can save it later
            state.lastAssignedIndex = currentIndex;
          }
        }

        // Save round-robin index progress if we made any changes
        if (successfulAllocations > 0) {
          await state.save();
        }
      }
    }

    // 5. Verify if we successfully got EXACTLY 3 providers
    if (assignedProviders.length !== 3) {
      throw new Error(`Failed to assign exactly 3 providers. Assigned ${assignedProviders.length} providers due to exhaustion of eligible providers' quotas.`);
    }

    // 6. Create assignments in database
    const assignmentPromises = assignedProviders.map(provider =>
      LeadAssignment.create({
        leadId: lead._id,
        providerId: provider._id,
      })
    );

    await Promise.all(assignmentPromises);

    return assignedProviders;

  } catch (error) {
    // CONCURRENCY ROLLBACK: Rollback all atomically reserved quotas
    if (reservedProviders.length > 0) {
      const rollbackPromises = reservedProviders.map(provider =>
        Provider.updateOne(
          { _id: provider._id },
          { $inc: { usedQuota: -1 } }
        )
      );
      await Promise.all(rollbackPromises);
    }

    // Delete the lead as well to maintain system consistency (transactional rollback)
    await Lead.deleteOne({ _id: lead._id });

    throw error;
  }
}
