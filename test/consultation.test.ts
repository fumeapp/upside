import { describe, expect, it, vi } from "vitest";
import { consultationSchema, isValidPhoneNumber } from "../shared/schemas/consultation";
import { buildConsultationEmail, escapeHtml, sendConsultationEmail } from "../server/utils/email";

describe("consultationSchema", () => {
  const validPayload = {
    firstName: "Jane",
    lastName: "Homeowner",
    phone: "(949) 555-0199",
    zipCode: "92614",
    email: "jane@example.com",
    contactMethod: "Phone Call" as const,
    productInterest: "Stiltz Duo Alta (Compact 2-Person)" as const,
    comments: "Looking at retrofitting next to our living room stairs.",
    veteranSpecial: true,
    smsOptIn: true,
  };

  it("accepts a valid consultation submission", () => {
    const result = consultationSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.firstName).toBe("Jane");
      expect(result.data.veteranSpecial).toBe(true);
      expect(result.data.website).toBe("");
    }
  });

  it("rejects invalid zip code and email", () => {
    const result = consultationSchema.safeParse({
      ...validPayload,
      zipCode: "9261",
      email: "not-an-email",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path[0]);
      expect(paths).toContain("zipCode");
      expect(paths).toContain("email");
    }
  });

  it("accepts a 3-field express phone submission without last name or email", () => {
    const result = consultationSchema.safeParse({
      firstName: "David",
      phone: "949-555-8811",
      zipCode: "92660",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.firstName).toBe("David");
      expect(result.data.lastName).toBe("");
      expect(result.data.contactMethod).toBe("Phone Call");
      const email = buildConsultationEmail(result.data);
      expect(email.subject).toContain("David (92660)");
    }
  });

  it("accepts a spec-guide email submission without phone", () => {
    const result = consultationSchema.safeParse({
      firstName: "Maria",
      email: "maria@example.com",
      zipCode: "90210",
      contactMethod: "Email",
      productInterest: "2026 Stiltz Spec & Pricing Guide",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      const email = buildConsultationEmail(result.data);
      expect(email.subject).toContain("Spec & Pricing Guide Download: Maria (90210)");
    }
  });

  it("rejects when neither phone nor email is provided", () => {
    const result = consultationSchema.safeParse({
      firstName: "NoContact",
      zipCode: "92614",
    });
    expect(result.success).toBe(false);
  });

  it("rejects short phone numbers even when padded with punctuation", () => {
    for (const badPhone of ["123456", "418-951", "(949) 12", "555-1234", "949-555-123", "94955501234"]) {
      expect(isValidPhoneNumber(badPhone)).toBe(false);
      const res = consultationSchema.safeParse({
        firstName: "ShortPhone",
        phone: badPhone,
        zipCode: "92614",
      });
      expect(res.success).toBe(false);
    }

    for (const goodPhone of ["(949) 555-0199", "949.555.0199", "9495550199", "1-949-555-0199", "+1 (949) 555-0199"]) {
      expect(isValidPhoneNumber(goodPhone)).toBe(true);
    }
  });
});

describe("consultation email builder & delivery", () => {
  it("escapes HTML special characters safely", () => {
    expect(escapeHtml(`<script>alert("x")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
    );
  });

  it("builds subject, html, and text with lead details", () => {
    const parsed = consultationSchema.parse({
      firstName: "Robert",
      lastName: "Miller",
      phone: "949-555-2200",
      zipCode: "92660",
      email: "robert@example.com",
      contactMethod: "Irvine Showroom Appointment",
      productInterest: "Stiltz Trio Alta (Wheelchair Accessible)",
      comments: "Remodeling our Newport Beach home <phase 2>.",
      veteranSpecial: true,
      smsOptIn: false,
    });

    const email = buildConsultationEmail(parsed);
    expect(email.subject).toContain("Robert Miller (92660)");
    expect(email.subject).toContain("Stiltz Trio Alta");
    expect(email.html).toContain("tel:9495552200");
    expect(email.html).toContain("&lt;phase 2&gt;");
    expect(email.html).toContain("Yes — requested details");
    expect(email.text).toContain("Veteran Special: Yes");
  });

  it("dispatches through Cloudflare SEND_EMAIL binding when available", async () => {
    const send = vi.fn().mockResolvedValue({ messageId: "msg_123" });
    const mockEvent = {
      context: {
        cloudflare: {
          env: {
            SEND_EMAIL: { send },
          },
        },
      },
    } as any;

    const parsed = consultationSchema.parse({
      firstName: "Susan",
      lastName: "Lee",
      phone: "949.555.0144",
      zipCode: "92614",
      email: "susan@example.com",
      contactMethod: "Email",
      productInterest: "Stiltz Duo Alta (Compact 2-Person)",
    });

    const result = await sendConsultationEmail(mockEvent, parsed, {
      from: "upside@fume.bio",
      to: "Jeff@UpsideLifts.com",
    });

    expect(result.delivered).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "upside@fume.bio",
        to: "Jeff@UpsideLifts.com",
        replyTo: "susan@example.com",
      }),
    );
  });
});
