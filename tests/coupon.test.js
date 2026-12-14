const { calculateCoupon } = require('../src/utils/coupon');

describe('Coupon rules', () => {
  it.each([
    [800, undefined, null, 0],
    [800, 'flower100', 'FLOWER100', 100],
    [1000, 'SPRING10', 'SPRING10', 100],
    [1234, 'SPRING10', 'SPRING10', 123],
    [1235, 'SPRING10', 'SPRING10', 124],
    [3500, 'SPRING10', 'SPRING10', 300],
    [1, 'SPRING10', 'SPRING10', 0]
  ])('calculates %i with %s', (subtotal, code, couponCode, discount) => {
    expect(calculateCoupon(subtotal, code)).toEqual({ couponCode, discount });
  });

  it.each(['SUMMER50', 'UNKNOWN', '', '__proto__', 'constructor', null, 123, [], {}])(
    'rejects invalid code %j', (code) => {
      expect(() => calculateCoupon(1000, code)).toThrow();
    }
  );
  it('rejects below threshold and invalid subtotals', () => {
    expect(() => calculateCoupon(799, 'FLOWER100')).toThrow();
    for (const subtotal of [-1, NaN, Infinity]) {
      expect(() => calculateCoupon(subtotal, 'SPRING10')).toThrow(TypeError);
    }
  });
});
