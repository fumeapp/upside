import { describe, expect, it, vi } from "vitest";
import {
  consultationSchema,
  isValidEmail,
  isValidName,
  isValidPhoneNumber,
  isValidZipCode,
  normalizePhoneNumber,
  sanitizeMultiLine,
  sanitizeSingleLine,
} from "../shared/schemas/consultation";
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

  it("rejects short, invalid NANP, and fake repeated phone numbers", () => {
    for (const badPhone of [
      "123456",
      "418-951",
      "(949) 12",
      "555-1234",
      "949-555-123",
      "94955501234",
      "000-000-0000",
      "111-222-3333",
      "123-456-7890",
      "222-222-2222",
      "999-999-9999",
      "911-555-0199",
      "(949) 123-4567",
      "(949) 000-0000",
      "(949) 911-1234",
      "949-555-ABCD",
    ]) {
      expect(isValidPhoneNumber(badPhone), `should reject ${badPhone}`).toBe(false);
      const res = consultationSchema.safeParse({
        firstName: "ShortPhone",
        phone: badPhone,
        zipCode: "92614",
      });
      expect(res.success, `schema should reject ${badPhone}`).toBe(false);
    }

    for (const goodPhone of [
      "(949) 555-0199",
      "949.555.0199",
      "9495550199",
      "1-949-555-0199",
      "+1 (949) 555-0199",
      "+44 20 7946 0958",
    ]) {
      expect(isValidPhoneNumber(goodPhone), `should accept ${goodPhone}`).toBe(true);
    }

    expect(normalizePhoneNumber("9495550199")).toBe("(949) 555-0199");
    expect(normalizePhoneNumber("1-949-555-0199")).toBe("(949) 555-0199");
    expect(normalizePhoneNumber("+1 949.555.0199")).toBe("(949) 555-0199");
  });

  it("validates and sanitizes names, emails, ZIP codes, comments, and attribution URLs", () => {
    // Rejects XSS, URLs, digits-only, and header injection in names
    for (const badName of [
      "<script>alert(1)</script>",
      "12345",
      "---",
      "https://spam.example.com",
      "Jane\r\nBcc:evil@example.com",
      "   ",
    ]) {
      expect(isValidName(badName), `should reject name ${badName}`).toBe(false);
    }

    // Accepts realistic international / hyphenated / apostrophe names
    for (const goodName of [
      "Jane",
      "Mary-Jane O'Connor",
      "Dr. José García, Jr.",
      "Bob & Sue",
    ]) {
      expect(isValidName(goodName), `should accept name ${goodName}`).toBe(true);
    }

    // Rejects weak/broken emails & invalid ZIPs
    for (const badEmail of ["a@b.c", "test@foo..com", "not-an-email", "a@localhost"]) {
      expect(isValidEmail(badEmail), `should reject email ${badEmail}`).toBe(false);
    }
    expect(isValidEmail("  Jane.Doe+stiltz@Example.COM ")).toBe(true);

    for (const badZip of ["00000", "00001", "9261", "99999", "abcde"]) {
      expect(isValidZipCode(badZip), `should reject zip ${badZip}`).toBe(false);
    }
    expect(isValidZipCode("92614")).toBe(true);
    expect(isValidZipCode("92614-1234")).toBe(true);

    // Strips control chars, dangerous HTML/scripts, and javascript: URLs
    expect(sanitizeSingleLine("Hello\r\nWorld\u0000\u200B")).toBe("Hello World");
    expect(
      sanitizeMultiLine("Line 1\r\n<script>alert(1)</script><img src=x onerror=alert(1)>Line 2"),
    ).toBe("Line 1\n  Line 2");

    const parsed = consultationSchema.parse({
      firstName: "  Jane\u200B  Doe  ",
      phone: "9495550199",
      email: "  JANE@Example.com ",
      zipCode: " 92614 ",
      comments: "Need 2-story lift <script>alert(1)</script> next to stairs.",
      pageUrl: "javascript:alert(1)",
      referrer: "https://google.com/\r\nInjected: yes",
    });

    expect(parsed.firstName).toBe("Jane Doe");
    expect(parsed.phone).toBe("(949) 555-0199");
    expect(parsed.email).toBe("jane@example.com");
    expect(parsed.zipCode).toBe("92614");
    expect(parsed.comments).not.toContain("<script>");
    expect(parsed.comments).toContain("Need 2-story lift");
    expect(parsed.pageUrl).toBe("");
    expect(parsed.referrer).not.toContain("\r");
    expect(parsed.referrer).not.toContain("\n");
  });

  it("requires an email address when Email contact method is selected", () => {
    const missingEmail = consultationSchema.safeParse({
      firstName: "Jane",
      phone: "(949) 555-0199",
      zipCode: "92614",
      contactMethod: "Email",
    });
    expect(missingEmail.success).toBe(false);
    if (!missingEmail.success) {
      expect(missingEmail.error.issues[0]?.path).toEqual(["email"]);
    }

    const withEmailOnly = consultationSchema.safeParse({
      firstName: "Jane",
      email: "jane@example.com",
      zipCode: "92614",
      contactMethod: "Email",
    });
    expect(withEmailOnly.success).toBe(true);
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
