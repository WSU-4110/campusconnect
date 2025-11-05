import {
  validatePassword,
  validatePasswordMatch,
  validateImageFiles,
  validateListingForm,
  formatPrice,
  validateEmail,
} from "./validationutils";

describe("Validation Utilities", () => {
  // 1) validatePassword
  describe("validatePassword", () => {
    test("rejects missing password", () => {
      const r = validatePassword("");
      expect(r.valid).toBe(false);
      expect(r.error).toBe("Password is required");
    });

    test("rejects < 6 chars", () => {
      const r = validatePassword("12345");
      expect(r.valid).toBe(false);
      expect(r.error).toBe("Password must be at least 6 characters");
    });

    test("accepts valid length", () => {
      const r = validatePassword("secret6");
      expect(r.valid).toBe(true);
      expect(r.error).toBeNull();
    });
  });

  // 2) validatePasswordMatch
  describe("validatePasswordMatch", () => {
    test("rejects non-matching passwords", () => {
      const r = validatePasswordMatch("password123", "password456");
      expect(r.valid).toBe(false);
      expect(r.error).toBe("Passwords do not match");
    });

    test("accepts matching passwords", () => {
      const r = validatePasswordMatch("same", "same");
      expect(r.valid).toBe(true);
      expect(r.error).toBeNull();
    });
  });

  // 3) validateImageFiles
  describe("validateImageFiles", () => {
    test("rejects when no files provided", () => {
      const r = validateImageFiles([]);
      expect(r.valid).toBe(false);
      expect(r.error).toBe("At least one image is required");
    });

    test("rejects non-image files", () => {
      const mockFiles = [{ type: "application/pdf", name: "document.pdf" }];
      const r = validateImageFiles(mockFiles);
      expect(r.valid).toBe(false);
      expect(r.error).toBe("Only image files are allowed");
    });

    test("accepts only image files", () => {
      const mockFiles = [
        { type: "image/png", name: "a.png" },
        { type: "image/jpeg", name: "b.jpg" },
      ];
      const r = validateImageFiles(mockFiles);
      expect(r.valid).toBe(true);
      expect(r.error).toBeNull();
    });
  });

  // 4) validateListingForm
  describe("validateListingForm", () => {
    test("accepts valid form data", () => {
      const formData = {
        title: "MacBook Pro",
        description: "A great laptop",
        campus_location: "Main Campus",
        price: 500,
      };
      const r = validateListingForm(formData);
      expect(r.valid).toBe(true);
      expect(r.error).toBeNull();
    });

    test("requires title", () => {
      const r = validateListingForm({
        title: "  ",
        description: "x",
        campus_location: "Main",
        price: 10,
      });
      expect(r.valid).toBe(false);
      expect(r.error).toBe("Title is required");
    });

    test("rejects negative price when provided", () => {
      const r = validateListingForm({
        title: "T",
        description: "D",
        campus_location: "Main",
        price: -1,
      });
      expect(r.valid).toBe(false);
      expect(r.error).toBe("Price cannot be negative");
    });
  });

  // 5) formatPrice
  describe("formatPrice", () => {
    test("handles zero", () => {
      expect(formatPrice(0)).toBe("$0.00");
    });

    test("formats numeric strings", () => {
      expect(formatPrice("12.5")).toBe("$12.50");
    });

    test("returns $0.00 on NaN inputs", () => {
      expect(formatPrice("abc")).toBe("$0.00");
    });
  });

  // 6) validateEmail
  describe("validateEmail", () => {
    test("rejects invalid format", () => {
      const r = validateEmail("notanemail");
      expect(r.valid).toBe(false);
      expect(r.error).toBe("Invalid email format");
    });

    test("accepts valid email", () => {
      const r = validateEmail("user@example.com");
      expect(r.valid).toBe(true);
      expect(r.error).toBeNull();
    });
  });
});
