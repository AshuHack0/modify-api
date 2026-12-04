import { hashToken, newEditToken, newShareCode, tokenMatches } from '../../src/modules/builds/share-code';

describe('share codes and edit tokens', () => {
  it('makes 6-character codes without look-alike characters', () => {
    for (let i = 0; i < 200; i++) expect(newShareCode()).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
  });

  it('only accepts the matching edit token', () => {
    const token = newEditToken();
    const hash = hashToken(token);
    expect(tokenMatches(token, hash)).toBe(true);
    expect(tokenMatches(newEditToken(), hash)).toBe(false);
    expect(tokenMatches(undefined, hash)).toBe(false);
  });
});
