<script setup lang="ts">
import { LEAD_STATUSES, type LeadSource, type LeadStatus } from "~~/shared/schemas/consultation";

useSeoMeta({
  title: "Leads Inbox",
  description: "Private lead log for Upside Home Lifts.",
  robots: "noindex, nofollow",
});

interface LeadRow {
  id: number;
  created_at: string;
  updated_at: string;
  source: LeadSource;
  status: LeadStatus;
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  zip_code: string;
  city: string;
  contact_method: string;
  product_interest: string;
  veteran_special: number;
  sms_opt_in: number;
  comments: string;
  internal_notes: string;
  page_url: string;
  referrer: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  gclid: string;
  external_id: string;
  is_test: number;
  email_delivered: number;
  email_error: string;
}

interface LeadsSummary {
  total: number;
  newCount: number;
  paidAdsCount: number;
  activePipelineCount: number;
  closedCount: number;
}

const toast = useToast();

const authenticated = ref(false);
const checkingAuth = ref(true);
const passcode = ref("");
const authError = ref("");
const authLoading = ref(false);

const loading = ref(false);
const leads = ref<LeadRow[]>([]);
const summary = ref<LeadsSummary>({
  total: 0,
  newCount: 0,
  paidAdsCount: 0,
  activePipelineCount: 0,
  closedCount: 0,
});

const statusFilter = ref<LeadStatus | "all">("all");
const sourceFilter = ref<LeadSource | "all">("all");
const includeTests = ref(false);
const searchQuery = ref("");
const savingIds = ref<Record<number, boolean>>({});
const notesDrafts = ref<Record<number, string>>({});

const statusOptions: { label: string; value: LeadStatus | "all" }[] = [
  { label: "All Statuses", value: "all" },
  { label: "New", value: "new" },
  { label: "Contacted", value: "contacted" },
  { label: "Showroom", value: "showroom" },
  { label: "Quoted", value: "quoted" },
  { label: "Closed", value: "closed" },
  { label: "Archived", value: "archived" },
];

const sourceOptions: { label: string; value: LeadSource | "all" }[] = [
  { label: "All Sources", value: "all" },
  { label: "Website Form", value: "website_form" },
  { label: "Price Estimator", value: "price_estimator" },
  { label: "Spec Guide", value: "spec_guide" },
  { label: "Google Ads 1-Tap", value: "google_lead_form" },
];

const rowStatusOptions = LEAD_STATUSES.map((s) => ({
  label: s.charAt(0).toUpperCase() + s.slice(1),
  value: s,
}));

const sourceLabelMap: Record<LeadSource, string> = {
  website_form: "Website Form",
  price_estimator: "30-Sec Estimator",
  spec_guide: "2026 Spec Guide",
  google_lead_form: "Google Ads 1-Tap",
};

const statusColorMap: Record<LeadStatus, "primary" | "info" | "warning" | "success" | "neutral"> = {
  new: "primary",
  contacted: "info",
  showroom: "warning",
  quoted: "warning",
  closed: "success",
  archived: "neutral",
};

const csvExportUrl = computed(() => {
  const params = new URLSearchParams({ format: "csv" });
  if (statusFilter.value !== "all") params.set("status", statusFilter.value);
  if (sourceFilter.value !== "all") params.set("source", sourceFilter.value);
  if (includeTests.value) params.set("includeTests", "1");
  return `/api/leads?${params.toString()}`;
});

const filteredLeads = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return leads.value;
  return leads.value.filter((lead) =>
    [
      lead.first_name,
      lead.last_name,
      lead.phone,
      lead.email,
      lead.zip_code,
      lead.city,
      lead.product_interest,
      lead.comments,
      lead.internal_notes,
      lead.page_url,
      lead.utm_campaign,
    ]
      .join(" ")
      .toLowerCase()
      .includes(q),
  );
});

function formatPacificDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function fullName(lead: LeadRow): string {
  return [lead.first_name, lead.last_name].filter(Boolean).join(" ") || "Unnamed Lead";
}

function isPaidAd(lead: LeadRow): boolean {
  return Boolean(lead.gclid) || lead.source === "google_lead_form" || lead.utm_medium === "cpc";
}

async function fetchLeads() {
  loading.value = true;
  try {
    const res = await $fetch<{ ok: boolean; summary: LeadsSummary; leads: LeadRow[] }>(
      "/api/leads",
      {
        query: {
          status: statusFilter.value,
          source: sourceFilter.value,
          includeTests: includeTests.value ? "1" : "0",
        },
      },
    );
    leads.value = res.leads;
    summary.value = res.summary;
    for (const lead of res.leads) {
      if (notesDrafts.value[lead.id] === undefined) {
        notesDrafts.value[lead.id] = lead.internal_notes || "";
      }
    }
    authenticated.value = true;
  } catch (err: unknown) {
    const statusCode = (err as { statusCode?: number; status?: number })?.statusCode ??
      (err as { status?: number })?.status;
    if (statusCode === 401) {
      authenticated.value = false;
    } else {
      toast.add({
        title: "Could not load leads",
        description: "Please try refreshing in a moment.",
        color: "error",
        icon: "i-lucide-alert-circle",
      });
    }
  } finally {
    loading.value = false;
    checkingAuth.value = false;
  }
}

async function signIn() {
  authError.value = "";
  if (!passcode.value.trim()) {
    authError.value = "Please enter the leads passcode.";
    return;
  }
  authLoading.value = true;
  try {
    await $fetch("/api/leads/auth", {
      method: "POST",
      body: { key: passcode.value.trim() },
    });
    passcode.value = "";
    authenticated.value = true;
    await fetchLeads();
  } catch {
    authError.value = "Invalid passcode. Please double-check and try again.";
  } finally {
    authLoading.value = false;
  }
}

async function signOut() {
  await $fetch("/api/leads/auth", { method: "DELETE" });
  authenticated.value = false;
  leads.value = [];
}

async function updateLeadStatus(lead: LeadRow, newStatus: LeadStatus) {
  savingIds.value[lead.id] = true;
  try {
    const res = await $fetch<{ ok: boolean; lead: LeadRow }>(`/api/leads/${lead.id}`, {
      method: "PATCH",
      body: { status: newStatus },
    });
    const idx = leads.value.findIndex((item) => item.id === lead.id);
    if (idx !== -1) leads.value[idx] = res.lead;
    toast.add({
      title: `Marked ${fullName(lead)} as ${newStatus}`,
      color: "primary",
      icon: "i-lucide-check",
    });
  } catch {
    toast.add({
      title: "Could not update status",
      color: "error",
      icon: "i-lucide-alert-circle",
    });
  } finally {
    savingIds.value[lead.id] = false;
  }
}

async function saveNotes(lead: LeadRow) {
  savingIds.value[lead.id] = true;
  try {
    const res = await $fetch<{ ok: boolean; lead: LeadRow }>(`/api/leads/${lead.id}`, {
      method: "PATCH",
      body: { internalNotes: notesDrafts.value[lead.id] ?? "" },
    });
    const idx = leads.value.findIndex((item) => item.id === lead.id);
    if (idx !== -1) leads.value[idx] = res.lead;
    toast.add({
      title: "Notes saved",
      color: "primary",
      icon: "i-lucide-check",
    });
  } catch {
    toast.add({
      title: "Could not save notes",
      color: "error",
      icon: "i-lucide-alert-circle",
    });
  } finally {
    savingIds.value[lead.id] = false;
  }
}

watch([statusFilter, sourceFilter, includeTests], () => {
  if (authenticated.value) {
    fetchLeads();
  }
});

onMounted(() => {
  fetchLeads();
});
</script>

<template>
  <UPage>
    <UContainer class="py-10 sm:py-14">
      <div v-if="checkingAuth" class="flex min-h-[40vh] items-center justify-center">
        <div class="text-muted flex items-center gap-2 text-sm">
          <UIcon name="i-lucide-loader-circle" class="size-5 animate-spin" />
          Checking access...
        </div>
      </div>

      <div
        v-else-if="!authenticated"
        class="border-default bg-elevated/60 mx-auto max-w-md rounded-2xl border p-6 shadow-lg sm:p-8"
      >
        <div class="space-y-2 text-center">
          <div
            class="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-full"
          >
            <UIcon name="i-lucide-lock" class="size-6" />
          </div>
          <h1 class="text-highlighted text-2xl font-bold tracking-tight">Upside Leads Inbox</h1>
          <p class="text-muted text-sm">
            Enter your admin passcode to view stored website and Google Ads leads.
          </p>
        </div>

        <form class="mt-6 space-y-4" novalidate @submit.prevent="signIn">
          <UAlert
            v-if="authError"
            color="error"
            variant="subtle"
            icon="i-lucide-alert-circle"
            :description="authError"
          />

          <UFormField label="Admin Passcode" name="passcode">
            <UInput
              v-model="passcode"
              type="password"
              placeholder="Enter passcode..."
              maxlength="256"
              size="lg"
              class="w-full"
              autofocus
            />
          </UFormField>

          <UButton
            type="submit"
            label="Unlock Leads Inbox"
            trailing-icon="i-lucide-arrow-right"
            color="primary"
            size="lg"
            :loading="authLoading"
            block
          />
        </form>
      </div>

      <div v-else class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <UBadge label="Cloudflare D1 · Live Lead Log" color="primary" variant="subtle" />
            <h1 class="text-highlighted mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Upside Home Lifts — Leads Inbox
            </h1>
            <p class="text-muted text-sm">
              Every website form, 30-second estimator, 2026 spec guide, and Google Ads 1-tap lead is
              stored automatically before emailing Jeff &amp; Kevin.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <UButton
              label="Refresh"
              icon="i-lucide-refresh-cw"
              color="neutral"
              variant="outline"
              size="sm"
              :loading="loading"
              @click="fetchLeads"
            />
            <UButton
              label="Export CSV"
              icon="i-lucide-download"
              color="primary"
              variant="solid"
              size="sm"
              :to="csvExportUrl"
              external
            />
            <UButton
              label="Sign Out"
              icon="i-lucide-log-out"
              color="neutral"
              variant="ghost"
              size="sm"
              @click="signOut"
            />
          </div>
        </div>

        <!-- KPI Summary -->
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div class="border-default bg-elevated/50 rounded-xl border p-4">
            <p class="text-muted text-xs font-medium uppercase tracking-wider">Total Stored</p>
            <p class="text-highlighted mt-1 text-3xl font-bold">{{ summary.total }}</p>
          </div>
          <div class="border-default bg-elevated/50 rounded-xl border p-4">
            <p class="text-muted text-xs font-medium uppercase tracking-wider">New / Uncontacted</p>
            <p class="text-primary mt-1 text-3xl font-bold">{{ summary.newCount }}</p>
          </div>
          <div class="border-default bg-elevated/50 rounded-xl border p-4">
            <p class="text-muted text-xs font-medium uppercase tracking-wider">Paid Google Ads</p>
            <p class="text-highlighted mt-1 text-3xl font-bold">{{ summary.paidAdsCount }}</p>
          </div>
          <div class="border-default bg-elevated/50 rounded-xl border p-4">
            <p class="text-muted text-xs font-medium uppercase tracking-wider">
              Active Pipeline / Closed
            </p>
            <p class="text-highlighted mt-1 text-3xl font-bold">
              {{ summary.activePipelineCount }}
              <span class="text-muted text-lg font-medium">/ {{ summary.closedCount }}</span>
            </p>
          </div>
        </div>

        <!-- Filters -->
        <div
          class="border-default bg-elevated/40 flex flex-wrap items-center gap-3 rounded-xl border p-3.5"
        >
          <UInput
            v-model="searchQuery"
            icon="i-lucide-search"
            placeholder="Search name, phone, email, ZIP, notes..."
            class="min-w-[220px] flex-1"
          />
          <USelect
            v-model="statusFilter"
            :items="statusOptions"
            value-key="value"
            class="w-40"
          />
          <USelect
            v-model="sourceFilter"
            :items="sourceOptions"
            value-key="value"
            class="w-44"
          />
          <UCheckbox v-model="includeTests" label="Show test leads" />
        </div>

        <!-- Empty State -->
        <div
          v-if="!loading && filteredLeads.length === 0"
          class="border-default bg-elevated/30 rounded-2xl border border-dashed p-10 text-center"
        >
          <UIcon name="i-lucide-inbox" class="text-muted mx-auto size-10" />
          <h2 class="text-highlighted mt-3 text-lg font-semibold">No matching leads yet</h2>
          <p class="text-muted mt-1 text-sm">
            New submissions from upsidelifts.com and Google Ads will appear here automatically.
          </p>
        </div>

        <!-- Lead Cards -->
        <div v-else class="space-y-4">
          <div
            v-for="lead in filteredLeads"
            :key="lead.id"
            class="border-default bg-default rounded-2xl border p-5 shadow-sm"
          >
            <div class="flex flex-wrap items-start justify-between gap-4">
              <div class="space-y-1.5">
                <div class="flex flex-wrap items-center gap-2">
                  <h2 class="text-highlighted text-lg font-bold">
                    #{{ lead.id }} · {{ fullName(lead) }}
                  </h2>
                  <UBadge
                    :label="lead.status.toUpperCase()"
                    :color="statusColorMap[lead.status]"
                    variant="subtle"
                    size="sm"
                  />
                  <UBadge
                    :label="sourceLabelMap[lead.source] || lead.source"
                    color="neutral"
                    variant="outline"
                    size="sm"
                  />
                  <UBadge
                    v-if="isPaidAd(lead)"
                    label="Google Ads"
                    color="success"
                    variant="subtle"
                    icon="i-lucide-megaphone"
                    size="sm"
                  />
                  <UBadge
                    v-if="lead.veteran_special"
                    label="Veteran Special"
                    color="info"
                    variant="subtle"
                    size="sm"
                  />
                  <UBadge
                    v-if="lead.is_test"
                    label="TEST"
                    color="warning"
                    variant="solid"
                    size="sm"
                  />
                </div>

                <div class="text-muted flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span class="inline-flex items-center gap-1">
                    <UIcon name="i-lucide-clock" class="size-3.5" />
                    {{ formatPacificDate(lead.created_at) }} PT
                  </span>
                  <a
                    v-if="lead.phone"
                    :href="`tel:${lead.phone.replace(/[^\d+]/g, '')}`"
                    class="text-primary inline-flex items-center gap-1 font-semibold hover:underline"
                  >
                    <UIcon name="i-lucide-phone" class="size-3.5" />
                    {{ lead.phone }}
                  </a>
                  <a
                    v-if="lead.email"
                    :href="`mailto:${lead.email}`"
                    class="text-primary inline-flex items-center gap-1 font-medium hover:underline"
                  >
                    <UIcon name="i-lucide-mail" class="size-3.5" />
                    {{ lead.email }}
                  </a>
                  <span v-if="lead.zip_code || lead.city" class="inline-flex items-center gap-1">
                    <UIcon name="i-lucide-map-pin" class="size-3.5" />
                    {{ [lead.city, lead.zip_code].filter(Boolean).join(", ") }}
                  </span>
                </div>
              </div>

              <div class="flex items-center gap-2">
                <USelect
                  :model-value="lead.status"
                  :items="rowStatusOptions"
                  value-key="value"
                  size="sm"
                  class="w-36"
                  :disabled="Boolean(savingIds[lead.id])"
                  @update:model-value="(val) => updateLeadStatus(lead, val as LeadStatus)"
                />
              </div>
            </div>

            <div class="mt-4 grid gap-3 border-t border-default pt-4 text-sm md:grid-cols-2">
              <div class="space-y-1.5">
                <p>
                  <span class="text-muted">Model Interest:</span>
                  <span class="text-highlighted font-medium">
                    {{ lead.product_interest || "Not specified" }}
                  </span>
                </p>
                <p>
                  <span class="text-muted">Preferred Contact:</span>
                  <span class="text-highlighted font-medium">
                    {{ lead.contact_method || "Not specified" }}
                  </span>
                </p>
                <p v-if="lead.page_url || lead.utm_source || lead.gclid" class="text-xs text-muted">
                  Attribution:
                  <span class="text-highlighted">
                    {{
                      [
                        lead.page_url ? `Page ${lead.page_url}` : "",
                        lead.utm_source ? `utm_source=${lead.utm_source}` : "",
                        lead.utm_medium ? `utm_medium=${lead.utm_medium}` : "",
                        lead.utm_campaign ? `utm_campaign=${lead.utm_campaign}` : "",
                        lead.gclid ? "gclid present" : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")
                    }}
                  </span>
                </p>
                <p class="text-xs">
                  <span
                    v-if="lead.email_delivered"
                    class="text-success inline-flex items-center gap-1 font-medium"
                  >
                    <UIcon name="i-lucide-mail-check" class="size-3.5" />
                    Email alert delivered
                  </span>
                  <span v-else class="text-warning inline-flex items-center gap-1 font-medium">
                    <UIcon name="i-lucide-mail-warning" class="size-3.5" />
                    Email not delivered{{ lead.email_error ? `: ${lead.email_error}` : "" }}
                  </span>
                </p>
                <div
                  v-if="lead.comments"
                  class="bg-elevated/60 text-toned mt-2 rounded-lg p-3 text-xs whitespace-pre-wrap"
                >
                  {{ lead.comments }}
                </div>
              </div>

              <div class="space-y-2">
                <label class="text-muted block text-xs font-medium uppercase tracking-wider">
                  Internal Notes (Jeff &amp; Kevin)
                </label>
                <UTextarea
                  v-model="notesDrafts[lead.id]"
                  :rows="3"
                  maxlength="4000"
                  placeholder="Called back, scheduled Irvine showroom ride, sent quote..."
                  class="w-full"
                />
                <div class="flex justify-end">
                  <UButton
                    label="Save Notes"
                    icon="i-lucide-save"
                    color="neutral"
                    variant="subtle"
                    size="xs"
                    :loading="Boolean(savingIds[lead.id])"
                    @click="saveNotes(lead)"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </UContainer>
  </UPage>
</template>
