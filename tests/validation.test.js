import { describe, it, expect } from 'vitest';
import { validateManifest, validateImageBlob } from '../src/sharing/validation.js';

const validManifest = {
  schema: 1,
  title: 'Countdown',
  description: '',
  targetTimestamp: Date.now() + 86400000,
  position: { x: 0.5, y: 0.5 },
  size: 1,
  desktopImage: null,
  mobileImage: null,
};

describe('shared clock validation', () => {
  it('accepts a valid manifest', () => {
    expect(validateManifest(validManifest)).toBe(true);
  });

  it('rejects unsupported schemas and invalid positions', () => {
    expect(() => validateManifest({ ...validManifest, schema: 99 })).toThrow(/schema/i);
    expect(() => validateManifest({ ...validManifest, position: { x: 0, y: 0.5 } })).toThrow(/position/i);
    expect(() => validateManifest({ ...validManifest, displayFormat: 'decades' })).toThrow(/display format/i);
  });

  it('detects unsupported image bytes', async () => {
    const blob = new Blob(['not an image'], { type: 'text/plain' });
    await expect(validateImageBlob(blob)).rejects.toThrow(/JPEG|PNG|WebP/i);
  });

  it('detects PNG signature', async () => {
    const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);
    const blob = await validateImageBlob(new Blob([png]));
    expect(blob.type).toBe('image/png');
  });
});
