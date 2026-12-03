import { describe, expect, it, vi } from "vitest";
import {
  buildGoogleLeadEmail,
  extractGoogleLeadFields,
  googleLeadSchema,
  sendGoogleLeadEmail,
  verifyGoogleKey,
} from "../server/utils/googleLead";

describe("Google Ads Lead Form webhook", () => {
  const samplePayload = {
    lead_id: "TeSter-123-ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    api_version: "1.0",
    form_id: 445307539129,
    campaign_id: 24556656163,
    google_key: "secret-key-123",
    is_test: false,
    user_column_data: [
      { column_name: "Full Name", string_value: "Patricia Hayes", column_id: "FULL_NAME" },
      { column_name: "User Phone", string_value: "+19495550192", column_id: "PHONE_NUMBER" },
      { column_name: "User Email", string_value: "patricia@example.com", column_id: "EMAIL" },
      { column_name: "Postal Code", string_value: "92660", column_id: "POSTAL_CODE" },
    ],
  };

  it("verifies webhook key safely", () => {
    expect(verifyGoogleKey("abc123", "abc123")).toBe(true);
    expect(verifyGoogleKey("abc124", "abc123")).toBe(false);
    expect(verifyGoogleKey("abc", "abc123")).toBe(false);
    expect(verifyGoogleKey("", "")).toBe(false);
  });

  it("extracts standard lead fields and custom answers", () => {
    const parsed = googleLeadSchema.parse({
      ...samplePayload,
      user_column_data: [
        { column_name: "First Name", string_value: "Alan", column_id: "FIRST_NAME" },
        { column_name: "Last Name", string_value: "Grant", column_id: "LAST_NAME" },
        { column_name: "Phone", string_value: "949-555-3344", column_id: "PHONE_NUMBER" },
        { column_name: "Stories", string_value: "3 floors", column_id: "CUSTOM_STORIES" },
      ],
    });
    const fields = extractGoogleLeadFields(parsed);
    expect(fields.fullName).toBe("Alan Grant");
    expect(fields.phone).toBe("949-555-3344");
    expect(fields.extras).toEqual([{ label: "Stories", value: "3 floors" }]);
  });

  it("tags test webhook emails clearly and escapes HTML", () => {
    const parsed = googleLeadSchema.parse({
      ...samplePayload,
      is_test: true,
      user_column_data: [
        { column_name: "Full Name", string_value: "First <Test>", column_id: "FULL_NAME" },
        { column_name: "Postal Code", string_value: "92614", column_id: "POSTAL_CODE" },
      ],
    });
    const email = buildGoogleLeadEmail(parsed);
    expect(email.subject).toBe("[TEST] New Google Ads 1-Tap Lead: First <Test> (92614)");
    expect(email.html).toContain("Webhook Test Ping");
    expect(email.html).toContain("First &lt;Test&gt;");
  });

  it("sends email through Cloudflare SEND_EMAIL binding", async () => {
    const send = vi.fn().mockResolvedValue({ messageId: "glead_1" });
    const mockEvent = {
      context: { cloudflare: { env: { SEND_EMAIL: { send } } } },
    } as any;
    const parsed = googleLeadSchema.parse(samplePayload);

    const res = await sendGoogleLeadEmail(mockEvent, parsed, {
      from: "upside@fume.bio",
      to: "Jeff@UpsideLifts.com",
    });

    expect(res.delivered).toBe(true);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "upside@fume.bio",
        to: "Jeff@UpsideLifts.com",
        replyTo: "patricia@example.com",
        subject: "New Google Ads 1-Tap Lead: Patricia Hayes (92660)",
      }),
    );
  });
});
