import { PricingError, calculateQuote } from '../../src/modules/pricing/price-calculator';

const data = {
  products: new Map([
    ['wheel-a', { id: 'wheel-a', slot: 'wheels', name: 'Wheel A', price: 85_000, component: 'wheels', finishes: [{ id: 'polished', name: 'Polished', price: 9_000 }] }],
    ['wing-b', { id: 'wing-b', slot: 'spoiler', name: 'Wing B', price: 60_000, component: 'spoiler', finishes: [] }],
  ]),
  paints: new Map([
    ['factory', { id: 'factory', name: 'Factory Finish', price: 0 }],
    ['racing-red', { id: 'racing-red', name: 'Racing Red', price: 95_000 }],
  ]),
  support: new Map([['wheels', 'replace']]),
  priceVersion: 1,
};

describe('calculateQuote', () => {
  it('adds paint, parts and finish extras', () => {
    const q = calculateQuote(
      { paint: { id: 'racing-red' }, selections: { wheels: { productId: 'wheel-a', finishId: 'polished' } } },
      data,
    );
    expect(q.total).toBe(95_000 + 85_000 + 9_000);
    expect(q.lineItems.map((l) => l.slot)).toEqual(['paint', 'wheels']);
    expect(q.warnings).toEqual([]);
  });

  it('leaves free factory paint off the bill', () => {
    const q = calculateQuote({ paint: { id: 'factory' }, selections: {} }, data);
    expect(q.lineItems).toEqual([]);
    expect(q.total).toBe(0);
  });

  it('warns when the 3D body cannot show a part', () => {
    const q = calculateQuote({ paint: { id: 'factory' }, selections: { spoiler: { productId: 'wing-b' } } }, data);
    expect(q.warnings[0]).toMatchObject({ slot: 'spoiler', code: 'preview_only' });
  });

  it('rejects a part in the wrong slot', () => {
    expect(() => calculateQuote({ paint: { id: 'factory' }, selections: { roof: { productId: 'wing-b' } } }, data)).toThrow(PricingError);
  });

  it('rejects unknown paint, product and finish', () => {
    expect(() => calculateQuote({ paint: { id: 'nope' }, selections: {} }, data)).toThrow('Paint nope not found.');
    expect(() => calculateQuote({ paint: { id: 'factory' }, selections: { wheels: { productId: 'x' } } }, data)).toThrow(PricingError);
    expect(() =>
      calculateQuote({ paint: { id: 'factory' }, selections: { wheels: { productId: 'wheel-a', finishId: 'gold' } } }, data),
    ).toThrow('Finish gold not found.');
  });
});
