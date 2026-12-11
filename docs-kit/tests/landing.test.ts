import { describe, expect, test } from 'bun:test';
import { landingImageProblem } from '../scripts/check-landing';

const alt = 'The overview screen with the memory gauge';
describe('landing picture check', () => {
  test('nothing set fails with a plain message', () => {
    expect(landingImageProblem({})).toContain('needs at least one real picture of the product');
  });
  test('a logo only fails', () => {
    expect(landingImageProblem({ heroImage: { src: '/brand/logo-light.svg', alt: 'The MaiPai logo mark' } })).toContain('logo');
    expect(landingImageProblem({ screens: [{ src: '/icon.png', alt }] })).not.toBe('');
  });
  test('the scaffold placeholder fails', () => {
    expect(landingImageProblem({ heroImage: { src: '/screens/TODO-screenshot.png', alt: 'TODO x' } })).not.toBe('');
  });
  test('a screenshot without alt text fails', () => {
    expect(landingImageProblem({ heroImage: { src: '/screens/overview.png', alt: '' } })).toContain('alt text');
  });
  test('a screenshot passes, as heroImage or as a screens entry', () => {
    expect(landingImageProblem({ heroImage: { src: '/screens/overview.png', alt } })).toBe('');
    expect(landingImageProblem({ heroImage: { src: '/brand/logo.svg', alt }, screens: [{ src: '/screens/a.gif', alt }] })).toBe('');
  });
  test('a missing file fails when the public folder is checked', () => {
    expect(landingImageProblem({ heroImage: { src: '/screens/nope.png', alt } }, '/nonexistent-public')).toContain('not in');
  });
});
