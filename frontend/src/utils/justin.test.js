import {
  validatePassword,
  validatePasswordMatch,
  validateImageFiles,
  validateListingForm,
  formatPrice,
  validateEmail
} from './validationUtils';

// 1
describe('Validation Utilities', () => {
  
  describe('validatePassword', () => {
    test('should reject passwords shorter than 6 characters', () => {
      const result = validatePassword('12345');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Password must be at least 6 characters');
    });
  });

  // 2
  describe('validatePasswordMatch', () => {
    test('should reject non-matching passwords', () => {
      const result = validatePasswordMatch('password123', 'password456');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Passwords do not match');
    });

  // 3
  describe('validateImageFiles', () => {
    test('should reject non-image files', () => {
      const mockFiles = [
        { type: 'application/pdf', name: 'document.pdf' }
      ];
      const result = validateImageFiles(mockFiles);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Only image files are allowed');
    });
  });

  // 4
  describe('validateListingForm', () => {
    test('should accept valid form data', () => {
      const formData = {
        title: 'MacBook Pro',
        description: 'A great laptop',
        campus_location: 'Main Campus',
        price: 500
      };
      const result = validateListingForm(formData);
      expect(result.valid).toBe(true);
      expect(result.error).toBe(null);
    });
  });

  // 5
  describe('formatPrice', () => {
    test('should handle zero', () => {
      expect(formatPrice(0)).toBe('$0.00');
    });
  });

  // 6
  describe('validateEmail', () => {

    test('should reject invalid email format', () => {
      const result1 = validateEmail('notanemail');
      expect(result1.valid).toBe(false);
      expect(result1.error).toBe('Invalid email format');

      const result2 = validateEmail('missing@domain');
      expect(result2.valid).toBe(false);
      expect(result2.error).toBe('Invalid email format');
    });
  });
})});