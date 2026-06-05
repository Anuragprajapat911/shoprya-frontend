/**
 * Format a numeric value as Indian currency (without symbol).
 * Returns '0' for non-numeric inputs.
 */
export const money = (value) => {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '0';
  return new Intl.NumberFormat('en-IN').format(num);
};

/**
 * Normalise an API response into a plain array.
 * Handles raw arrays, Spring Page objects ({ content: [] }), and wrapped data ({ data: [] }).
 */
export const asArray = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.content)) return value.content;
  if (Array.isArray(value?.data)) return value.data;
  return [];
};

/**
 * Extract every role / authority token from a user object,
 * supporting multiple backend shapes (single string, array, Spring authorities list, etc.).
 */
export const getRoleTokens = (user) => {
  if (!user || typeof user !== 'object') return [];

  const values = [
    user.role,
    user.userRole,
    user.roleName,
    user.type,
    ...(Array.isArray(user.roles) ? user.roles : []),
    ...(Array.isArray(user.authorities) ? user.authorities : []),
  ];

  const tokens = values
    .flatMap((value) => {
      if (!value) return [];
      if (typeof value === 'string') return [value];
      if (typeof value === 'object') return [value.authority, value.role, value.name].filter(Boolean);
      return [];
    })
    .flatMap((item) => String(item).split(','))
    .map((item) => item.trim())
    .filter(Boolean);

  return Array.from(new Set(tokens));
};

/**
 * Split a comma-separated image-URL string into an array of trimmed, non-empty URLs.
 */
export const parseImages = (value) =>
  String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

/**
 * Try to extract a password-reset token from an API response payload.
 * Checks common field locations first, then falls back to regex matching the message body.
 */
export const extractResetToken = (payload) => {
  if (!payload || typeof payload !== 'object') return '';

  const directToken =
    payload?.data?.token ||
    payload?.data?.resetToken ||
    payload?.token ||
    payload?.resetToken ||
    '';
  if (typeof directToken === 'string' && directToken.trim()) return directToken.trim();

  const message = String(payload?.message || payload?.data?.message || '');
  const tokenMatch =
    message.match(/reset token[:\s]+([A-Za-z0-9._-]+)/i) ||
    message.match(/token[:\s]+([A-Za-z0-9._-]+)/i);
  return tokenMatch?.[1] || '';
};

/**
 * Dynamically load the Razorpay checkout script.
 * Resolves `true` when the script is ready, `false` on failure.
 */
export const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
