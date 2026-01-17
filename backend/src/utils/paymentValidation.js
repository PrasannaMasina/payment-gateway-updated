// =====================
// VPA VALIDATION
// =====================
function isValidVPA(vpa) {
  const vpaRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;
  return vpaRegex.test(vpa);
}

// =====================
// LUHN ALGORITHM
// =====================
function isValidCardNumber(number) {
  const cleaned = number.replace(/[\s-]/g, '');

  if (!/^\d{13,19}$/.test(cleaned)) return false;

  let sum = 0;
  let shouldDouble = false;

  for (let i = cleaned.length - 1; i >= 0; i--) {
    let digit = parseInt(cleaned[i], 10);

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

// =====================
// CARD NETWORK DETECTION
// =====================
function detectCardNetwork(number) {
  const cleaned = number.replace(/[\s-]/g, '');

  if (/^4/.test(cleaned)) return 'visa';
  if (/^(51|52|53|54|55)/.test(cleaned)) return 'mastercard';
  if (/^(34|37)/.test(cleaned)) return 'amex';
  if (/^(60|65|8[1-9])/.test(cleaned)) return 'rupay';

  return 'unknown';
}

// =====================
// EXPIRY VALIDATION
// =====================
function isValidExpiry(month, year) {
  let expMonth = parseInt(month, 10);
  let expYear = parseInt(year, 10);

  if (isNaN(expMonth) || expMonth < 1 || expMonth > 12) return false;

  if (year.length === 2) {
    expYear += 2000;
  }

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  if (expYear < currentYear) return false;
  if (expYear === currentYear && expMonth < currentMonth) return false;

  return true;
}

module.exports = {
  isValidVPA,
  isValidCardNumber,
  detectCardNetwork,
  isValidExpiry
};
