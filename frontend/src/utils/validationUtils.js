// frontend/src/utils/validationUtils.js

export function validatePassword(password) {
  if (!password) {
    return { valid: false, error: "Password is required" };
  }

  if (password.length < 6) {
    return { valid: false, error: "Password must be at least 6 characters" };
  }

  return { valid: true, error: null };
}

export function validatePasswordMatch(password, confirmPassword) {
  if (password !== confirmPassword) {
    return { valid: false, error: "Passwords do not match" };
  }

  return { valid: true, error: null };
}

export function validateImageFiles(files) {
  if (!files || files.length === 0) {
    return { valid: false, error: "At least one image is required" };
  }

  const fileArray = Array.from(files);
  const invalidFiles = fileArray.filter(file => !file.type.startsWith("image/"));

  if (invalidFiles.length > 0) {
    return { valid: false, error: "Only image files are allowed" };
  }

  return { valid: true, error: null };
}

export function validateListingForm(formData) {
  if (!formData.title || formData.title.trim() === "") {
    return { valid: false, error: "Title is required" };
  }

  if (!formData.description || formData.description.trim() === "") {
    return { valid: false, error: "Description is required" };
  }

  if (!formData.campus_location) {
    return { valid: false, error: "Campus location is required" };
  }

  if (formData.price && formData.price < 0) {
    return { valid: false, error: "Price cannot be negative" };
  }

  return { valid: true, error: null };
}

export function formatPrice(price) {
  const numPrice = typeof price === 'string' ? parseFloat(price) : price;

  if (isNaN(numPrice)) {
    return "$0.00";
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(numPrice);
}

export function validateEmail(email) {
  if (!email) {
    return { valid: false, error: "Email is required" };
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(email)) {
    return { valid: false, error: "Invalid email format" };
  }

  return { valid: true, error: null };
}

// ✅ NEW FUNCTION: Akshat's addition
export function validatePhoneNumber(phone) {
  if (!phone) {
    return { valid: false, error: "Phone number is required" };
  }

  const phonePattern = /^[0-9]{10}$/;

  if (!phonePattern.test(phone)) {
    return { valid: false, error: "Invalid phone number format" };
  }

  return { valid: true, error: null };
}