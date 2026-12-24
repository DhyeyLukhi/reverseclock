import { beforeEach, describe, expect, it, vi } from 'vitest';
import JSZip from 'jszip';

const { putClock } = vi.hoisted(() => ({ putClock: vi.fn() }));
vi.mock('../src/storage/database.js', () => ({ putClock }));

import { createClockRecord } from '../src/clock/engine.js';
import { createClockManifest } from '../src/sharing/export.js';
import { importClockFile } from '../src/sharing/import.js';

beforeEach(() => {
  putClock.mockReset();
});

describe('clock display format sharing', () => {
  it('includes a clock format in exported manifests', () => {
    const clock = createClockRecord({
      id: 'exported-clock',
      title: 'Long event',
      targetTimestamp: Date.now() + 2 * 365 * 24 * 60 * 60 * 1000,
      displayFormat: 'years',
    });

    expect(createClockManifest(clock).displayFormat).toBe('years');
  });

  it('preserves the saved format when importing a clock', async () => {
    const zip = new JSZip();
    zip.file('manifest.json', JSON.stringify({
      schema: 1,
      title: 'Imported clock',
      description: '',
      targetTimestamp: Date.now() + 2 * 365 * 24 * 60 * 60 * 1000,
      displayFormat: 'months',
      position: { x: 0.5, y: 0.5 },
      size: 1,
      desktopImage: null,
      mobileImage: null,
    }));
    const blob = await zip.generateAsync({ type: 'blob' });
    const file = Object.assign(blob, { name: 'clock.rcclock' });

    const result = await importClockFile(file);

    expect(result.clock.displayFormat).toBe('months');
    expect(putClock).toHaveBeenCalledWith(expect.objectContaining({ displayFormat: 'months' }));
  });
});
