/**
 * Utility functions for listing operations
 * These functions handle formatting, validation, and data transformation for listings
 */

/**
 * Formats a price value to a currency string
 * @param {number|string} price - The price to format
 * @returns {string} Formatted price string (e.g., "$123.45")
 */
export function formatPrice(price) {
  if (price === null || price === undefined || price === '') {
    return '$0.00';
  }
  const numPrice = typeof price === 'string' ? parseFloat(price) : price;
  if (isNaN(numPrice) || numPrice < 0) {
    return '$0.00';
  }
  return `$${numPrice.toFixed(2)}`;
}

/**
 * Formats a date string or Date object to a readable format
 * @param {string|Date} date - The date to format
 * @returns {string} Formatted date string (e.g., "Jan 15, 2024")
 */
export function formatListingDate(date) {
  if (!date) return 'Unknown date';
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(dateObj.getTime())) {
    return 'Invalid date';
  }
  return dateObj.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Validates listing form data
 * @param {Object} formData - The form data to validate
 * @returns {Object} Validation result with valid (boolean) and error (string|null)
 */
export function validateListingData(formData) {
  if (!formData) {
    return { valid: false, error: 'Form data is required' };
  }

  if (!formData.title || formData.title.trim().length === 0) {
    return { valid: false, error: 'Title is required' };
  }

  if (formData.title.trim().length < 3) {
    return { valid: false, error: 'Title must be at least 3 characters long' };
  }

  if (!formData.description || formData.description.trim().length === 0) {
    return { valid: false, error: 'Description is required' };
  }

  if (formData.description.trim().length < 10) {
    return { valid: false, error: 'Description must be at least 10 characters long' };
  }

  if (formData.price !== undefined && formData.price !== null && formData.price !== '') {
    const numPrice = typeof formData.price === 'string' ? parseFloat(formData.price) : formData.price;
    if (isNaN(numPrice) || numPrice < 0) {
      return { valid: false, error: 'Price must be a valid positive number' };
    }
  }

  if (!formData.campus_location || formData.campus_location.trim().length === 0) {
    return { valid: false, error: 'Campus location is required' };
  }

  return { valid: true, error: null };
}

/**
 * Normalizes campus location string (capitalizes first letter of each word)
 * @param {string} location - The campus location string
 * @returns {string} Normalized location string
 */
export function normalizeCampusLocation(location) {
  if (!location || typeof location !== 'string') {
    return '';
  }
  return location
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Truncates text to a specified length with ellipsis
 * @param {string} text - The text to truncate
 * @param {number} maxLength - Maximum length before truncation
 * @returns {string} Truncated text with ellipsis if needed
 */
export function truncateText(text, maxLength = 100) {
  if (!text || typeof text !== 'string') {
    return '';
  }
  if (text.length <= maxLength) {
    return text;
  }
  return text.substring(0, maxLength).trim() + '...';
}

/**
 * Generates a preview text for a listing
 * @param {Object} listing - The listing object
 * @returns {string} Preview text combining title and truncated description
 */
export function generateListingPreview(listing) {
  if (!listing) {
    return '';
  }
  const title = listing.title || 'Untitled Listing';
  const description = truncateText(listing.description || '', 50);
  return description ? `${title}: ${description}` : title;
}

