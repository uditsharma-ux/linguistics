import { describe, expect, it } from 'vitest';
import { parseRequest } from '../../../src/lib/styledna/intent';
import { extractRequirements, findForRequirement } from '../../../src/lib/styledna/requirements';
import { DEFAULT_DNA } from '../../../src/lib/styledna/types';

describe('explicit garment requirements vs colour preferences', () => {
  it('reads "black trousers" as a requirement, not as a palette change', () => {
    const p = parseRequest('Dinner in Delhi, black trousers, under ₹10,000', DEFAULT_DNA);
    expect(p.requirements.map((r) => r.phrase)).toEqual(['black trousers']);
    expect(p.dnaPatch.palette).toBeUndefined();
    expect(p.dnaPatch.budgetInr).toBe(10000);
    expect(p.dnaPatch.occasions).toEqual(['evening']);
  });
  it('still treats a bare colour as a general preference', () => {
    const p = parseRequest('Dinner, I like black', DEFAULT_DNA);
    expect(p.requirements).toEqual([]);
    expect(p.dnaPatch.palette).toEqual(['noir']);
  });
  it('accepts "trousers in black"', () => {
    expect(extractRequirements('trousers in black').requirements[0].phrase).toBe('black trousers');
  });
  it('leaves edit phrases such as "use the white shirt" to the edit parser', () => {
    const p = parseRequest('use the white shirt', DEFAULT_DNA);
    expect(p.requirements).toEqual([]);
    expect(p.edits).toEqual([{ type: 'set', garmentId: 'g-white-shirt' }]);
  });
  it('ignores a negated requirement', () => {
    expect(parseRequest('dinner, no black trousers', DEFAULT_DNA).requirements).toEqual([]);
  });
});

describe('matching compares the real colour name, not the tone bucket', () => {
  const req = (text: string) => extractRequirements(text).requirements[0];
  it('has no black trousers: charcoal is the closest, never an exact match', () => {
    const m = findForRequirement(req('black trousers'));
    expect(m.exact).toEqual([]);
    expect(m.closest[0].id).toBe('g-trousers');
    expect(m.closest[0].colorName).toBe('Charcoal');
  });
  it('matches charcoal trousers exactly', () => {
    expect(findForRequirement(req('charcoal trousers')).exact.map((g) => g.id)).toEqual(['g-trousers']);
  });
  it('matches other exact pieces', () => {
    expect(findForRequirement(req('white shirt')).exact.map((g) => g.id)).toEqual(['g-white-shirt']);
    expect(findForRequirement(req('black skirt')).exact.map((g) => g.id)).toEqual(['g-maxi-skirt']);
    expect(findForRequirement(req('black flats')).exact.map((g) => g.id)).toEqual(['g-ballet-flats']);
  });
  it('reports no exact match for a colour the catalogue lacks', () => {
    expect(findForRequirement(req('red jeans')).exact).toEqual([]);
  });
});

describe('budget stripping must not eat garment words', () => {
  it('"trousers, under ₹10,000" keeps the word trousers intact', () => {
    const p = parseRequest('black trousers, under ₹10,000', DEFAULT_DNA);
    expect(p.requirements.map((r) => r.phrase)).toEqual(['black trousers']);
  });
});
