import { isDisplayFormat } from '../clock/engine.js';

export const MAX_ARCHIVE_BYTES = 15 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const SCHEMA_VERSION = 1;

export function isSafeTimestamp(value) {
  return Number.isFinite(value) && value >= 0 && value <= 8.64e15;
}

export function validateManifest(manifest) {
  if (!manifest || typeof manifest !== 'object') throw new Error('The clock manifest is missing or invalid.');
  if (manifest.schema !== SCHEMA_VERSION) throw new Error('This clock file uses an unsupported schema version.');
  if (typeof manifest.targetTimestamp !== 'number' || !isSafeTimestamp(manifest.targetTimestamp)) {
    throw new Error('The clock has an invalid target timestamp.');
  }
  if (manifest.displayFormat !== undefined && !isDisplayFormat(manifest.displayFormat)) {
    throw new Error('The clock display format is invalid.');
  }
  if (typeof manifest.title !== 'string' || manifest.title.length > 80) {
    throw new Error('The clock title is missing or too long.');
  }
  if (typeof manifest.description !== 'string' || manifest.description.length > 300) {
    throw new Error('The clock description is invalid.');
  }
  const position = manifest.position;
  if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) {
    throw new Error('The clock position is invalid.');
  }
  if (position.x < 0.25 || position.x > 0.75 || position.y < 0.2 || position.y > 0.8) {
    throw new Error('The clock position is outside the supported range.');
  }
  if (!Number.isFinite(manifest.size) || manifest.size < 0.65 || manifest.size > 1.25) {
    throw new Error('The clock size is invalid.');
  }
  if (manifest.desktopImage !== null && manifest.desktopImage !== 'desktop.webp') {
    throw new Error('The desktop background reference is invalid.');
  }
  if (manifest.mobileImage !== null && manifest.mobileImage !== 'mobile.webp') {
    throw new Error('The mobile background reference is invalid.');
  }
  return true;
}

export async function validateImageBlob(blob) {
  if (!blob || !(blob instanceof Blob)) throw new Error('A referenced background image is invalid.');
  if (blob.size > MAX_IMAGE_BYTES) throw new Error('A background image exceeds the 8 MB limit.');
  const bytes = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  let type = null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) type = 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) type = 'image/png';
  if (
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  ) type = 'image/webp';
  if (!type) throw new Error('A background image is not JPEG, PNG, or WebP.');
  return new Blob([await blob.arrayBuffer()], { type });
}
