import { csvCell } from '../../src/modules/admin/csv';
import { LoginLimiter } from '../../src/modules/auth/login-limiter';

describe('LoginLimiter', () => {
  it('blocks after 5 failures and opens again after 15 minutes', () => {
    const limiter = new LoginLimiter();
    for (let i = 0; i < 5; i++) {
      expect(() => limiter.check(['a'], 0)).not.toThrow();
      limiter.fail(['a'], 0);
    }
    expect(() => limiter.check(['a'], 1000)).toThrow('Too many attempts');
    expect(() => limiter.check(['a'], 15 * 60 * 1000)).not.toThrow();
  });
});

describe('csvCell', () => {
  it('neutralises spreadsheet formulas but keeps phone numbers', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('@cmd')).toBe("'@cmd");
    expect(csvCell('+919812345678')).toBe('+919812345678');
  });
});
