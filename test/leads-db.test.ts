import { describe, expect, it, vi } from "vitest";
import type { H3Event } from "h3";
import {
  dispatchEmailToRecipients,
  parseMailRecipients,
  sendConsultationEmail,
} from "../server/utils/email";
import {
  insertLead,
  leadsToCsv,
  listLeads,
  updateLeadEmailStatus,
  updateLeadRecord,
  type D1DatabaseBinding,
  type LeadRecord,
} from "../server/utils/leadsDb";

const makeMockDb = () => {
  const calls: { query: string; params: unknown[] }[] = [];
  const sampleRow: LeadRecord = {
    id: 42,
    created_at: "2026-12-06T07:00:00.000Z",
    updated_at: "2026-12-06T07:00:00.000Z",
    source: "website_form",
    status: "new",
    first_name: "Jane",
    last_name: "Doe",
    phone: "949-555-1234",
    email: "jane@example.com",
    zip_code: "92614",
    city: "Irvine",
    contact_method: "Phone Call",
    product_interest: "Stiltz Trio Alta (Wheelchair Accessible)",
    veteran_special: 1,
    sms_opt_in: 0,
    comments: "Interested in 2-story retrofit",
    internal_notes: "",
    page_url: "/cost?gclid=abc123",
    referrer: "https://www.google.com/",
    utm_source: "google",
    utm_medium: "cpc",
    utm_campaign: "socal",
    utm_term: "stiltz home lift",
    gclid: "abc123",
    external_id: "",
    is_test: 0,
    email_delivered: 1,
    email_error: "",
  };

  const db: D1DatabaseBinding = {
    prepare: (query: string) => ({
      bind: (...params: unknown[]) => {
        calls.push({ query, params });
        return {
          bind: () => {
            throw new Error("nested bind not expected");
          },
          run: async () => ({ success: true, meta: { last_row_id: 42, changes: 1 } }),
          all: async <T>() => ({ results: [sampleRow as unknown as T] }),
          first: async <T>() => sampleRow as unknown as T,
        };
      },
      run: async () => ({ success: true, meta: { last_row_id: 42, changes: 1 } }),
      all: async <T>() => ({ results: [sampleRow as unknown as T] }),
      first: async <T>() => sampleRow as unknown as T,
    }),
  };

  return { db, calls, sampleRow };
};

describe("multi-recipient lead email delivery", () => {
  it("parses comma-separated recipients cleanly", () => {
    expect(parseMailRecipients("Jeff@UpsideLifts.com, acidjazz@gmail.com , ")).toEqual([
      "Jeff@UpsideLifts.com",
      "acidjazz@gmail.com",
    ]);
  });

  it("delivers to every recipient independently even if one fails", async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce({ ok: true })
      .mockRejectedValueOnce(new Error("temporary bounce"));

    const res = await dispatchEmailToRecipients(
      { send },
      {
        from: "upside@fume.bio",
        to: "Jeff@UpsideLifts.com,acidjazz@gmail.com",
        subject: "Test",
        html: "<p>Hi</p>",
      },
    );

    expect(send).toHaveBeenCalledTimes(2);
    expect(res.delivered).toBe(true);
    expect(res.sentTo).toEqual(["Jeff@UpsideLifts.com"]);
    expect(res.errors).toEqual(["temporary bounce"]);
  });

  it("sends consultation email to both Jeff and Kevin", async () => {
    const send = vi.fn().mockResolvedValue({ ok: true });
    const fakeEvent = {
      context: {
        cloudflare: {
          env: {
            SEND_EMAIL: { send },
          },
        },
      },
    } as unknown as H3Event;

    const result = await sendConsultationEmail(
      fakeEvent,
      {
        firstName: "Jane",
        lastName: "Doe",
        phone: "949-555-1234",
        zipCode: "92614",
        email: "jane@example.com",
        contactMethod: "Phone Call",
        productInterest: "Stiltz Duo Alta (Compact 2-Person)",
        comments: "",
        veteranSpecial: false,
        smsOptIn: false,
        website: "",
        pageUrl: "/cost",
        referrer: "",
        utmSource: "google",
        utmMedium: "cpc",
        utmCampaign: "",
        utmTerm: "",
        gclid: "test-gclid",
      },
      {
        from: "upside@fume.bio",
        to: "Jeff@UpsideLifts.com,acidjazz@gmail.com",
      },
    );

    expect(result.delivered).toBe(true);
    expect(result.sentTo).toEqual(["Jeff@UpsideLifts.com", "acidjazz@gmail.com"]);
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0]?.[0].html).toContain("Google Ads (gclid)");
  });
});

describe("D1 leads repository & CSV export", () => {
  it("inserts, lists, and updates leads cleanly", async () => {
    const { db, calls } = makeMockDb();

    const inserted = await insertLead(db, {
      source: "website_form",
      firstName: "Jane",
      phone: "949-555-1234",
      zipCode: "92614",
      gclid: "abc123",
    });
    expect(inserted.id).toBe(42);

    await updateLeadEmailStatus(db, 42, true);
    const leads = await listLeads(db, { status: "new", source: "website_form" });
    expect(leads).toHaveLength(1);

    const updated = await updateLeadRecord(db, 42, {
      status: "contacted",
      internalNotes: "Scheduled Irvine showroom visit",
    });
    expect(updated?.id).toBe(42);
    expect(calls.length).toBe(5);
  });

  it("exports CSV with proper quoting and spreadsheet formula neutralization", () => {
    const { sampleRow } = makeMockDb();
    const csv = leadsToCsv([
      {
        ...sampleRow,
        first_name: "=CMD()",
        comments: 'Needs "quiet" lift, 2 floors',
      },
    ]);

    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("First Name,Last Name,Phone");
    expect(lines[1]).toContain("'=CMD()");
    expect(lines[1]).toContain('"Needs ""quiet"" lift, 2 floors"');
  });
});
