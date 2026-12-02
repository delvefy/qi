import { hashString, type GameState } from '../core';
import { fromEnvelope, SaveFormatError, toEnvelope, type DecodedSave } from './serialize';

const PREFIX = 'QI1:';

function utf8ToBase64(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function base64ToUtf8(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/** `QI1:<base64 json>.<checksum>` — copy-paste friendly. */
export function exportSave(state: GameState, now: number): string {
  const json = JSON.stringify(toEnvelope(state, now));
  return `${PREFIX}${utf8ToBase64(json)}.${hashString(json)}`;
}

export function importSave(text: string): DecodedSave {
  const clean = text.replace(/\s+/g, '');
  if (!clean.startsWith(PREFIX)) throw new SaveFormatError('This does not look like a Qi save string.');
  const [b64, checksum] = clean.slice(PREFIX.length).split('.');
  let json: string;
  try {
    json = base64ToUtf8(b64 ?? '');
  } catch {
    throw new SaveFormatError('Save string is damaged (bad base64).');
  }
  if (checksum !== hashString(json)) throw new SaveFormatError('Save string is incomplete or was altered (checksum mismatch).');
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new SaveFormatError('Save string is damaged (bad JSON).');
  }
  return fromEnvelope(raw);
}
