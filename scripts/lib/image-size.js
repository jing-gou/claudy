'use strict';

// Minimal image dimension parser. Reads only the file header; no dependencies.

const fs = require('fs');

const HEADER_BYTES = 512 * 1024;

// SOF0-SOF15, excluding DHT (C4), JPG (C8), DAC (CC).
const SOF_MARKERS = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7,
  0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);

function ascii(buffer, offset, length) {
  return buffer.toString('ascii', offset, offset + length);
}

function pngSize(buffer) {
  if (buffer.length < 24) return null;
  if (buffer.readUInt32BE(0) !== 0x89504e47 || buffer.readUInt32BE(4) !== 0x0d0a1a0a) {
    return null;
  }
  if (ascii(buffer, 12, 4) !== 'IHDR') return null;
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  return width > 0 && height > 0 ? { width, height, type: 'png' } : null;
}

function jpegOrientation(buffer, offset, segmentLength) {
  const start = offset + 2;
  const end = Math.min(offset + segmentLength, buffer.length);
  if (start + 6 > end) return 1;
  if (buffer.toString('ascii', start, start + 4) !== 'Exif') return 1;
  if (buffer[start + 4] !== 0 || buffer[start + 5] !== 0) return 1;

  const tiff = start + 6;
  if (tiff + 8 > end) return 1;

  const littleEndian = buffer.toString('ascii', tiff, tiff + 2) === 'II';
  const read16 = littleEndian ? Buffer.prototype.readUInt16LE : Buffer.prototype.readUInt16BE;
  const read32 = littleEndian ? Buffer.prototype.readUInt32LE : Buffer.prototype.readUInt32BE;

  if (read16.call(buffer, tiff + 2) !== 42) return 1;
  const ifdOffset = read32.call(buffer, tiff + 4);
  let pointer = tiff + ifdOffset;
  if (pointer + 2 > end) return 1;

  const entries = read16.call(buffer, pointer);
  pointer += 2;

  for (let i = 0; i < entries; i += 1, pointer += 12) {
    if (pointer + 12 > end) return 1;
    if (read16.call(buffer, pointer) !== 0x0112) continue;
    const type = read16.call(buffer, pointer + 2);
    const count = read32.call(buffer, pointer + 4);
    if (type === 3 && count >= 1) return read16.call(buffer, pointer + 8);
  }

  return 1;
}

function jpegSize(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;

  let offset = 2;
  let orientation = 1;
  while (offset + 1 < buffer.length) {
    if (buffer[offset] !== 0xff) return null;

    // Skip padding 0xFF bytes before the marker code.
    let markerOffset = offset;
    while (markerOffset < buffer.length && buffer[markerOffset] === 0xff) markerOffset++;
    if (markerOffset >= buffer.length) return null;

    const marker = buffer[markerOffset];
    offset = markerOffset + 1;

    // Markers without a payload.
    if (marker === 0x01 || marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    // EOI or start of scan: dimensions precede these in valid files.
    if (marker === 0xd9 || marker === 0xda) return null;

    if (offset + 2 > buffer.length) return null;
    const segmentLength = buffer.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buffer.length) return null;

    if (marker === 0xe1 && orientation === 1) {
      orientation = jpegOrientation(buffer, offset, segmentLength);
    }

    if (SOF_MARKERS.has(marker) && segmentLength >= 7) {
      let height = buffer.readUInt16BE(offset + 3);
      let width = buffer.readUInt16BE(offset + 5);
      // EXIF orientation 5-8 means the displayed image is rotated by 90/270 degrees.
      if (orientation >= 5 && orientation <= 8) {
        const swapped = width;
        width = height;
        height = swapped;
      }
      return width > 0 && height > 0 ? { width, height, type: 'jpg' } : null;
    }

    offset += segmentLength;
  }
  return null;
}

function gifSize(buffer) {
  if (buffer.length < 10) return null;
  const signature = ascii(buffer, 0, 6);
  if (signature !== 'GIF87a' && signature !== 'GIF89a') return null;
  const width = buffer.readUInt16LE(6);
  const height = buffer.readUInt16LE(8);
  return width > 0 && height > 0 ? { width, height, type: 'gif' } : null;
}

function webpSize(buffer) {
  if (buffer.length < 30) return null;
  if (ascii(buffer, 0, 4) !== 'RIFF' || ascii(buffer, 8, 4) !== 'WEBP') return null;

  const chunk = ascii(buffer, 12, 4);
  const payload = 20;

  if (chunk === 'VP8X') {
    // 1 byte flags + 3 reserved bytes + 24-bit canvas width/height minus one.
    if (buffer.length < payload + 10) return null;
    const width = buffer.readUIntLE(payload + 4, 3) + 1;
    const height = buffer.readUIntLE(payload + 7, 3) + 1;
    return { width, height, type: 'webp' };
  }

  if (chunk === 'VP8L') {
    // 0x2F signature followed by 14-bit width and height, both minus one.
    if (buffer.length < payload + 5 || buffer[payload] !== 0x2f) return null;
    const bits = buffer.readUInt32LE(payload + 1);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >>> 14) & 0x3fff) + 1;
    return { width, height, type: 'webp' };
  }

  if (chunk === 'VP8 ') {
    // Frame tag (3 bytes) + start code, then 14-bit width and height.
    if (buffer.length < payload + 10) return null;
    if (buffer[payload + 3] !== 0x9d || buffer[payload + 4] !== 0x01 || buffer[payload + 5] !== 0x2a) {
      return null;
    }
    const width = buffer.readUInt16LE(payload + 6) & 0x3fff;
    const height = buffer.readUInt16LE(payload + 8) & 0x3fff;
    return width > 0 && height > 0 ? { width, height, type: 'webp' } : null;
  }

  return null;
}

function sizeFromBuffer(buffer) {
  if (!Buffer.isBuffer(buffer)) return null;
  try {
    return pngSize(buffer) || jpegSize(buffer) || gifSize(buffer) || webpSize(buffer);
  } catch (err) {
    return null;
  }
}

function sizeFromFile(filePath) {
  let fd;
  try {
    fd = fs.openSync(filePath, 'r');
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.size === 0) return null;

    const length = Math.min(stat.size, HEADER_BYTES);
    const header = Buffer.alloc(length);
    let read = 0;
    while (read < length) {
      const bytes = fs.readSync(fd, header, read, length - read, read);
      if (bytes === 0) break;
      read += bytes;
    }

    return sizeFromBuffer(read === length ? header : header.subarray(0, read));
  } catch (err) {
    return null;
  } finally {
    if (fd !== undefined) {
      try {
        fs.closeSync(fd);
      } catch (err) {
        // Ignore close errors.
      }
    }
  }
}

module.exports = { sizeFromBuffer, sizeFromFile };
