const COUPONS = Object.freeze({
  FLOWER100: { minimum: 800, fixed: 100 },
  SPRING10: { minimum: 0, rate: 0.1, maximum: 300 },
  SUMMER50: { expired: true }
});

function calculateCoupon(subtotal, couponCode) {
  if (!Number.isFinite(subtotal) || subtotal < 0) {
    throw new TypeError('subtotal 必須為非負有限數');
  }
  if (couponCode === undefined) return { couponCode: null, discount: 0 };
  if (typeof couponCode !== 'string') throw new TypeError('優惠碼必須為字串');
  const code = couponCode.trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(COUPONS, code)) throw new Error('無效的優惠碼');
  const rule = COUPONS[code];
  if (rule.expired) throw new Error('優惠碼已失效');
  if (subtotal < rule.minimum) throw new Error(`商品小計須滿 ${rule.minimum} 元才可使用此優惠碼`);
  const discount = rule.fixed ?? Math.min(Math.round(subtotal * rule.rate), rule.maximum);
  return { couponCode: code, discount: Math.min(discount, subtotal) };
}

module.exports = { calculateCoupon };
