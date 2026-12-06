export interface LeadAttribution {
  pageUrl: string;
  referrer: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string;
  gclid: string;
}

const STORAGE_KEY = "upside_lead_attribution_v1";

interface StoredAttribution {
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  gclid?: string;
}

export function captureLeadAttribution(): void {
  if (!import.meta.client) return;

  try {
    const existingRaw = sessionStorage.getItem(STORAGE_KEY);
    const existing: StoredAttribution = existingRaw ? JSON.parse(existingRaw) : {};
    const params = new URLSearchParams(window.location.search);

    const next: StoredAttribution = {
      referrer: existing.referrer || document.referrer || "",
      utmSource: params.get("utm_source") || existing.utmSource || "",
      utmMedium: params.get("utm_medium") || existing.utmMedium || "",
      utmCampaign: params.get("utm_campaign") || existing.utmCampaign || "",
      utmTerm: params.get("utm_term") || existing.utmTerm || "",
      gclid: params.get("gclid") || existing.gclid || "",
    };

    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function useLeadAttribution() {
  const getLeadAttribution = (): LeadAttribution => {
    if (!import.meta.client) {
      return {
        pageUrl: "",
        referrer: "",
        utmSource: "",
        utmMedium: "",
        utmCampaign: "",
        utmTerm: "",
        gclid: "",
      };
    }

    captureLeadAttribution();

    let stored: StoredAttribution = {};
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      stored = raw ? JSON.parse(raw) : {};
    } catch {
      stored = {};
    }

    return {
      pageUrl: `${window.location.pathname}${window.location.search}`.slice(0, 500),
      referrer: (stored.referrer || document.referrer || "").slice(0, 500),
      utmSource: (stored.utmSource || "").slice(0, 120),
      utmMedium: (stored.utmMedium || "").slice(0, 120),
      utmCampaign: (stored.utmCampaign || "").slice(0, 200),
      utmTerm: (stored.utmTerm || "").slice(0, 200),
      gclid: (stored.gclid || "").slice(0, 200),
    };
  };

  return {
    getLeadAttribution,
  };
}
