import JSZip from 'jszip';
import { putClock } from '../storage/database.js';
import { createClockRecord } from '../clock/engine.js';
import { MAX_ARCHIVE_BYTES, validateManifest, validateImageBlob } from './validation.js';

async function readClockFile(file) {
  if (file.size > MAX_ARCHIVE_BYTES) throw new Error('The clock file exceeds the 15 MB size limit.');
  if (!file.name.toLowerCase().endsWith('.rcclock')) throw new Error('Choose a .rcclock file.');

  let zip;
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer(), { checkCRC32: true });
  } catch {
    throw new Error('The clock file is not a valid ZIP archive.');
  }

  const allowed = new Set(['manifest.json', 'desktop.webp', 'mobile.webp']);
  const entries = Object.values(zip.files);
  if (entries.some((entry) => entry.dir || !allowed.has(entry.name) || entry.name.includes('../'))) {
    throw new Error('The clock file contains unexpected or unsafe entries.');
  }
  if (!zip.files['manifest.json']) throw new Error('The clock file does not contain a manifest.');

  let manifest;
  try {
    manifest = JSON.parse(await zip.files['manifest.json'].async('string'));
  } catch {
    throw new Error('The clock manifest is malformed.');
  }
  validateManifest(manifest);

  const desktopEntry = manifest.desktopImage ? zip.files[manifest.desktopImage] : null;
  const mobileEntry = manifest.mobileImage ? zip.files[manifest.mobileImage] : null;
  if (manifest.desktopImage && !desktopEntry) throw new Error('The desktop image is missing.');
  if (manifest.mobileImage && !mobileEntry) throw new Error('The mobile image is missing.');

  const desktopImage = desktopEntry
    ? await validateImageBlob(await desktopEntry.async('blob'))
    : null;
  const mobileImage = mobileEntry
    ? await validateImageBlob(await mobileEntry.async('blob'))
    : null;

  return { manifest, desktopImage, mobileImage };
}

export async function importClockFile(file, existingClocks = [], forceCopy = false) {
  const { manifest, desktopImage, mobileImage } = await readClockFile(file);

  const duplicate = existingClocks.find((clock) =>
    clock.targetTimestamp === manifest.targetTimestamp &&
    clock.title === manifest.title &&
    clock.description === (manifest.description || '')
  );
  if (duplicate && !forceCopy) return { duplicate: true };

  const clock = createClockRecord({
    id: crypto.randomUUID(),
    title: manifest.title,
    description: manifest.description,
    targetTimestamp: manifest.targetTimestamp,
    displayFormat: manifest.displayFormat,
  });
  clock.position = { ...manifest.position };
  clock.size = manifest.size;
  clock.desktopImage = desktopImage;
  clock.mobileImage = mobileImage;
  await putClock(clock);
  return { duplicate: false, clock };
}
