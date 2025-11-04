# Unit Testing Assignment Report
## CSC 4110 - Assignment 5: Unit Testing

---

## Unit Testing Framework

**Framework:** Jest (via React Testing Library)

**Why Jest was selected:**
- Jest is the default testing framework for React applications created with Create React App
- It provides a comprehensive testing solution with built-in assertion library, mocking capabilities, and code coverage
- The team standardizes on Jest for consistency across the frontend codebase
- Jest integrates seamlessly with React Testing Library for component and utility function testing

**Setup Details:**
- Jest is pre-configured via `react-scripts` in `package.json`
- Test files follow the naming convention `*.test.js`
- Custom matchers from `@testing-library/jest-dom` are available via `setupTests.js`
- Tests run using `npm test` command

---

## Code Example

### Implementation Files

**Source File:** `frontend/src/utils/listingUtils.js`
- Contains 6 distinct utility functions for listing operations:
  1. `formatPrice()` - Formats numeric prices to currency strings
  2. `formatListingDate()` - Formats dates to readable strings
  3. `validateListingData()` - Validates listing form data
  4. `normalizeCampusLocation()` - Normalizes campus location strings
  5. `truncateText()` - Truncates text with ellipsis
  6. `generateListingPreview()` - Generates preview text for listings

**Test File:** `frontend/src/utils/listingUtils.test.js`
- Contains 29 comprehensive unit tests covering all 6 functions
- Tests follow the six characteristics of good unit tests:
  - **Fast**: All tests execute in under 2 seconds
  - **Independent**: Each test is isolated and can run independently
  - **Repeatable**: Tests produce consistent results on every run
  - **Self-validating**: Tests have clear pass/fail criteria via assertions
  - **Timely**: Tests were written alongside the code
  - **Thorough**: Tests cover happy paths, edge cases, and error conditions

### Test Structure Example

```javascript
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
```

---

## Running Tests

### Command Line

Navigate to the `frontend` directory and run:

```bash
cd frontend
npm test -- --testPathPattern=listingUtils.test.js --watchAll=false
```

For CI/non-interactive mode (recommended):

```bash
cd frontend
# Windows PowerShell:
$env:CI='true'; npm test -- --testPathPattern=listingUtils.test.js --watchAll=false

# Windows CMD:
set CI=true && npm test -- --testPathPattern=listingUtils.test.js --watchAll=false

# Linux/Mac:
CI=true npm test -- --testPathPattern=listingUtils.test.js --watchAll=false
```

### From IDE

If using VS Code or other IDEs:
1. Open the test file `frontend/src/utils/listingUtils.test.js`
2. Click the "Run Test" button that appears above test cases
3. Or use the test explorer panel if available

---

## Test Results

### Summary
- **Total Test Suites:** 1 passed (listingUtils.test.js)
- **Total Tests:** 29 passed
- **Test Execution Time:** ~1.5 seconds
- **Coverage:** 6 distinct methods tested

### Test Breakdown by Function

1. **formatPrice** - 4 test cases
   - Valid price formatting
   - String price handling
   - Null/undefined/empty value handling
   - Invalid price handling

2. **formatListingDate** - 3 test cases
   - Valid date string formatting
   - Date object formatting
   - Invalid date handling

3. **validateListingData** - 8 test cases
   - Valid form data acceptance
   - Missing title rejection
   - Short title rejection
   - Missing description rejection
   - Short description rejection
   - Invalid price rejection
   - Missing campus location rejection
   - Null/undefined form data rejection

4. **normalizeCampusLocation** - 4 test cases
   - Capitalization of words
   - Already capitalized locations
   - Single word locations
   - Null/undefined/empty string handling

5. **truncateText** - 5 test cases
   - Text truncation for long text
   - No truncation for short text
   - Default maxLength usage
   - Null/undefined/empty string handling
   - Non-string input handling

6. **generateListingPreview** - 5 test cases
   - Preview with title and description
   - Listing with only title
   - Empty description handling
   - Missing title handling
   - Null/undefined listing handling

### Console Output

```
PASS src/utils/listingUtils.test.js
  Listing Utilities
    formatPrice
      ✓ should format valid price to currency string (1 ms)
      ✓ should handle string prices (1 ms)
      ✓ should handle null, undefined, and empty values
      ✓ should handle invalid prices (1 ms)
    formatListingDate
      ✓ should format valid date string (14 ms)
      ✓ should format Date object (1 ms)
      ✓ should handle invalid dates (1 ms)
    validateListingData
      ✓ should accept valid form data
      ✓ should reject missing title
      ✓ should reject title shorter than 3 characters (1 ms)
      ✓ should reject missing description (1 ms)
      ✓ should reject description shorter than 10 characters (1 ms)
      ✓ should reject invalid price
      ✓ should reject missing campus location
      ✓ should reject null or undefined form data
    normalizeCampusLocation
      ✓ should capitalize first letter of each word
      ✓ should handle already capitalized locations
      ✓ should handle single word locations
      ✓ should handle null, undefined, and empty strings
    truncateText
      ✓ should truncate text longer than maxLength
      ✓ should not truncate text shorter than maxLength
      ✓ should use default maxLength of 100
      ✓ should handle null, undefined, and empty strings
      ✓ should handle non-string inputs
    generateListingPreview
      ✓ should generate preview with title and description
      ✓ should handle listing with only title
      ✓ should handle empty description
      ✓ should handle missing title
      ✓ should handle null or undefined listing

Test Suites: 1 passed, 1 total
Tests:       29 passed, 29 total
Snapshots:   0 total
Time:        1.527 s
Ran all test suites.
```

---

## Commit Links

**Branch:** `chi_unittest`

**Files Added:**
- `frontend/src/utils/listingUtils.js` - Utility functions implementation
- `frontend/src/utils/listingUtils.test.js` - Unit tests

**Commit Message:**
```
Add unit tests for listing utilities

- Created listingUtils.js with 6 utility functions:
  * formatPrice: Formats prices to currency strings
  * formatListingDate: Formats dates to readable format
  * validateListingData: Validates listing form data
  * normalizeCampusLocation: Normalizes campus location strings
  * truncateText: Truncates text with ellipsis
  * generateListingPreview: Generates listing preview text

- Added comprehensive unit tests (29 tests total)
- All tests passing, covering happy paths and edge cases
- Tests follow FAST principles (Fast, Independent, Repeatable, Self-validating, Timely, Thorough)
```

**GitHub Commit Link:**  
*(To be added after pushing to repository)*
```
https://github.com/WSU-4110/campusconnect/commit/[COMMIT_HASH]
```

---

## How to Verify Tests Pass

### Quick Verification Steps:

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Run the specific test file:**
   ```bash
   npm test -- --testPathPattern=listingUtils.test.js --watchAll=false
   ```

3. **Look for output showing:**
   - `PASS src/utils/listingUtils.test.js`
   - `Tests: 29 passed, 29 total`
   - No failing tests in the listingUtils.test.js file

### Expected Output:
- ✅ All 29 tests should pass
- ✅ Test execution time should be under 2 seconds
- ✅ No errors related to listingUtils.test.js

### Note:
If `App.test.js` shows failures, that's a pre-existing issue unrelated to this assignment. Focus on the `listingUtils.test.js` results.

---

## Assignment Requirements Checklist

- ✅ **Framework Selection:** Jest (matching team standard)
- ✅ **Classes/Methods Selected:** 6 distinct utility functions in `listingUtils.js`
- ✅ **Test Count:** 29 total unit tests (exceeds minimum of 6)
- ✅ **Distinct Methods:** 6 distinct methods tested (no overlap with teammates)
- ✅ **Test Characteristics:** All tests follow FAST principles
- ✅ **Tests Execute Successfully:** All 29 tests pass
- ✅ **Branch Created:** `chi_unittest` branch
- ✅ **Code Committed:** Ready for commit and push
- ✅ **Documentation:** This report completed

---

## Screenshots

### Screenshot 1: Test Execution Results
*(Take screenshot of terminal showing: `PASS src/utils/listingUtils.test.js` and `Tests: 29 passed`)*

### Screenshot 2: formatPrice Tests
*(Take screenshot showing formatPrice test cases passing)*

### Screenshot 3: formatListingDate Tests
*(Take screenshot showing formatListingDate test cases passing)*

### Screenshot 4: validateListingData Tests
*(Take screenshot showing validateListingData test cases passing)*

### Screenshot 5: normalizeCampusLocation Tests
*(Take screenshot showing normalizeCampusLocation test cases passing)*

### Screenshot 6: truncateText and generateListingPreview Tests
*(Take screenshot showing remaining test cases passing)*

---

## Conclusion

This assignment successfully implements comprehensive unit tests for listing utility functions. All 29 tests pass, covering 6 distinct methods with thorough edge case and error condition testing. The tests are fast, independent, repeatable, self-validating, timely, and thorough, meeting all assignment requirements.

