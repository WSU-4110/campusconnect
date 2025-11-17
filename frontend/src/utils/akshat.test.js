// frontend/src/utils/akshat.test.js
import {
  validatePassword,
  validatePasswordMatch,
  validateImageFiles,
  validateListingForm,
  formatPrice,
  validateEmail,
  validatePhoneNumber
} from './validationUtils';

describe('Akshat - Validation Utilities', () => {

  // 1️⃣ validatePassword
  test('accepts a strong password of 6+ characters', () => {
    const result = validatePassword('strong123');
    expect(result.valid).toBe(true);
    expect(result.error).toBe(null);
  });

  // 2️⃣ validatePasswordMatch
  test('passes when passwords match', () => {
    const result = validatePasswordMatch('campus123', 'campus123');
    expect(result.valid).toBe(true);
  });

  // 3️⃣ validateImageFiles
  test('rejects when no images are uploaded', () => {
    const result = validateImageFiles([]);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('At least one image is required');
  });

  // 4️⃣ validateListingForm
  test('rejects form with missing title', () => {
    const result = validateListingForm({
      title: '',
      description: 'Nice item',
      campus_location: 'North Campus',
      price: 200
    });
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Title is required');
  });

  // 5️⃣ formatPrice
  test('returns $0.00 for invalid numeric string', () => {
    const result = formatPrice('notANumber');
    expect(result).toBe('$0.00');
  });

  // 6️⃣ validatePhoneNumber (new)
  test('rejects invalid phone numbers and accepts valid ones', () => {
    const invalid = validatePhoneNumber('12345');
    expect(invalid.valid).toBe(false);
    expect(invalid.error).toBe('Invalid phone number format');

    const valid = validatePhoneNumber('3135559876');
    expect(valid.valid).toBe(true);
    expect(valid.error).toBe(null);
  });
});