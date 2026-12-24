import JSZip from 'jszip';
import { getClockDisplayFormat } from '../clock/engine.js';

export function createClockManifest(clock) {
  return {
    schema: 1,
    title: clock.title,
    description: clock.description || '',
    targetTimestamp: clock.targetTimestamp,
    displayFormat: getClockDisplayFormat(clock),
    position: clock.position || { x: 0.5, y: 0.5 },
    size: clock.size || 1,
    desktopImage: clock.desktopImage ? 'desktop.webp' : null,
    mobileImage: clock.mobileImage ? 'mobile.webp' : null,
  };
}

export async function exportClock(clock) {
  if (!clock) throw new Error('Choose a clock to export.');
  const zip = new JSZip();
  zip.file('manifest.json', JSON.stringify(createClockManifest(clock), null, 2));
  if (clock.desktopImage) zip.file('desktop.webp', await clock.desktopImage.arrayBuffer());
  if (clock.mobileImage) zip.file('mobile.webp', await clock.mobileImage.arrayBuffer());

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  const safeTitle = (clock.title || 'clock').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${safeTitle || 'clock'}.rcclock`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
