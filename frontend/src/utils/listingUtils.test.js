import {
  formatPrice,
  formatListingDate,
  validateListingData,
  normalizeCampusLocation,
  truncateText,
  generateListingPreview
} from './listingUtils';

describe('Listing Utilities', () => {
  
  // Test 1: formatPrice function
  describe('formatPrice', () => {
    test('should format valid price to currency string', () => {
      expect(formatPrice(123.45)).toBe('$123.45');
      expect(formatPrice(0)).toBe('$0.00');
      expect(formatPrice(1000)).toBe('$1000.00');
    });

    test('should handle string prices', () => {
      expect(formatPrice('123.45')).toBe('$123.45');
      expect(formatPrice('0')).toBe('$0.00');
    });

    test('should handle null, undefined, and empty values', () => {
      expect(formatPrice(null)).toBe('$0.00');
      expect(formatPrice(undefined)).toBe('$0.00');
      expect(formatPrice('')).toBe('$0.00');
    });

    test('should handle invalid prices', () => {
      expect(formatPrice('invalid')).toBe('$0.00');
      expect(formatPrice(-10)).toBe('$0.00');
      expect(formatPrice(NaN)).toBe('$0.00');
    });
  });

  // Test 2: formatListingDate function
  describe('formatListingDate', () => {
    test('should format valid date string', () => {
      const dateStr = '2024-01-15T10:30:00Z';
      const result = formatListingDate(dateStr);
      expect(result).toMatch(/Jan/);
      expect(result).toMatch(/2024/);
      expect(result).not.toBe('Invalid date');
      expect(result).not.toBe('Unknown date');
    });

    test('should format Date object', () => {
      const date = new Date('2024-03-20');
      const result = formatListingDate(date);
      expect(result).toMatch(/Mar/);
      expect(result).toMatch(/2024/);
      expect(result).not.toBe('Invalid date');
      expect(result).not.toBe('Unknown date');
    });

    test('should handle invalid dates', () => {
      expect(formatListingDate('invalid-date')).toBe('Invalid date');
      expect(formatListingDate(null)).toBe('Unknown date');
      expect(formatListingDate(undefined)).toBe('Unknown date');
    });
  });

  // Test 3: validateListingData function
  describe('validateListingData', () => {
    test('should accept valid form data', () => {
      const validData = {
        title: 'MacBook Pro',
        description: 'A great laptop for students',
        price: 500,
        campus_location: 'Main Campus'
      };
      const result = validateListingData(validData);
      expect(result.valid).toBe(true);
      expect(result.error).toBe(null);
    });

    test('should reject missing title', () => {
      const data = {
        description: 'A great laptop',
        price: 500,
        campus_location: 'Main Campus'
      };
      const result = validateListingData(data);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Title is required');
    });

    test('should reject title shorter than 3 characters', () => {
      const data = {
        title: 'AB',
        description: 'A great laptop',
        campus_location: 'Main Campus'
      };
      const result = validateListingData(data);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Title must be at least 3 characters long');
    });

    test('should reject missing description', () => {
      const data = {
        title: 'MacBook Pro',
        price: 500,
        campus_location: 'Main Campus'
      };
      const result = validateListingData(data);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Description is required');
    });

    test('should reject description shorter than 10 characters', () => {
      const data = {
        title: 'MacBook Pro',
        description: 'Short',
        campus_location: 'Main Campus'
      };
      const result = validateListingData(data);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Description must be at least 10 characters long');
    });

    test('should reject invalid price', () => {
      const data = {
        title: 'MacBook Pro',
        description: 'A great laptop for students',
        price: -100,
        campus_location: 'Main Campus'
      };
      const result = validateListingData(data);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Price must be a valid positive number');
    });

    test('should reject missing campus location', () => {
      const data = {
        title: 'MacBook Pro',
        description: 'A great laptop for students',
        price: 500
      };
      const result = validateListingData(data);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Campus location is required');
    });

    test('should reject null or undefined form data', () => {
      const result1 = validateListingData(null);
      expect(result1.valid).toBe(false);
      expect(result1.error).toBe('Form data is required');

      const result2 = validateListingData(undefined);
      expect(result2.valid).toBe(false);
      expect(result2.error).toBe('Form data is required');
    });
  });

  // Test 4: normalizeCampusLocation function
  describe('normalizeCampusLocation', () => {
    test('should capitalize first letter of each word', () => {
      expect(normalizeCampusLocation('main campus')).toBe('Main Campus');
      expect(normalizeCampusLocation('north campus')).toBe('North Campus');
      expect(normalizeCampusLocation('south campus')).toBe('South Campus');
    });

    test('should handle already capitalized locations', () => {
      expect(normalizeCampusLocation('Main Campus')).toBe('Main Campus');
      expect(normalizeCampusLocation('NORTH CAMPUS')).toBe('North Campus');
    });

    test('should handle single word locations', () => {
      expect(normalizeCampusLocation('main')).toBe('Main');
      expect(normalizeCampusLocation('north')).toBe('North');
    });

    test('should handle null, undefined, and empty strings', () => {
      expect(normalizeCampusLocation(null)).toBe('');
      expect(normalizeCampusLocation(undefined)).toBe('');
      expect(normalizeCampusLocation('')).toBe('');
    });
  });

  // Test 5: truncateText function
  describe('truncateText', () => {
    test('should truncate text longer than maxLength', () => {
      const longText = 'This is a very long text that needs to be truncated';
      const result = truncateText(longText, 20);
      expect(result).toBe('This is a very long...');
      expect(result.length).toBeLessThanOrEqual(23); // 20 + '...'
    });

    test('should not truncate text shorter than maxLength', () => {
      const shortText = 'Short text';
      const result = truncateText(shortText, 100);
      expect(result).toBe('Short text');
    });

    test('should use default maxLength of 100', () => {
      const text = 'A'.repeat(150);
      const result = truncateText(text);
      expect(result.length).toBe(103); // 100 + '...'
      expect(result).toContain('...');
    });

    test('should handle null, undefined, and empty strings', () => {
      expect(truncateText(null)).toBe('');
      expect(truncateText(undefined)).toBe('');
      expect(truncateText('')).toBe('');
    });

    test('should handle non-string inputs', () => {
      expect(truncateText(123)).toBe('');
      expect(truncateText({})).toBe('');
    });
  });

  // Test 6: generateListingPreview function
  describe('generateListingPreview', () => {
    test('should generate preview with title and description', () => {
      const listing = {
        title: 'MacBook Pro',
        description: 'A great laptop for students studying computer science'
      };
      const result = generateListingPreview(listing);
      expect(result).toContain('MacBook Pro');
      expect(result).toContain('A great laptop for students studying computer scie...');
    });

    test('should handle listing with only title', () => {
      const listing = {
        title: 'MacBook Pro'
      };
      const result = generateListingPreview(listing);
      expect(result).toBe('MacBook Pro');
    });

    test('should handle empty description', () => {
      const listing = {
        title: 'MacBook Pro',
        description: ''
      };
      const result = generateListingPreview(listing);
      expect(result).toBe('MacBook Pro');
    });

    test('should handle missing title', () => {
      const listing = {
        description: 'A great laptop'
      };
      const result = generateListingPreview(listing);
      expect(result).toContain('Untitled Listing');
    });

    test('should handle null or undefined listing', () => {
      expect(generateListingPreview(null)).toBe('');
      expect(generateListingPreview(undefined)).toBe('');
    });
  });
});

