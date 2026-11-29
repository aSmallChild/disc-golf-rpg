/**
 * Minimal PNG reader and writer (Node only) for tests and the course-building script.
 * The game itself decodes PNGs in the browser. Supports 8-bit grey, RGB and RGBA, no interlacing.
 */
import { crc32, deflateSync, inflateSync } from 'node:zlib';
import type { RawImage } from '../layers.ts';

const SIGNATURE = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10);

const chunk = (type: string, data: Uint8Array): Uint8Array => {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
};

/** Writes opaque RGB (alpha is dropped), so any editor opens the layer. */
export const encodePng = (image: RawImage): Uint8Array => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(image.width, 0);
  header.writeUInt32BE(image.height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const rows = Array.from({ length: image.height }, (_, row) =>
    Buffer.from([
      0,
      ...Array.from({ length: image.width * 3 }, (_, offset) => {
        const column = Math.floor(offset / 3);
        return image.pixels[(row * image.width + column) * 4 + (offset % 3)] ?? 0;
      }),
    ]),
  );
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', new Uint8Array()),
  ]);
};

const paeth = (left: number, up: number, upLeft: number): number => {
  const estimate = left + up - upLeft;
  const toLeft = Math.abs(estimate - left);
  const toUp = Math.abs(estimate - up);
  const toUpLeft = Math.abs(estimate - upLeft);
  if (toLeft <= toUp && toLeft <= toUpLeft) return left;
  return toUp <= toUpLeft ? up : upLeft;
};

export const decodePng = (bytes: Uint8Array): RawImage => {
  const data = Buffer.from(bytes);
  if (!data.subarray(0, 8).equals(SIGNATURE)) throw new Error('Not a PNG file');
  const chunks = new Map<string, Buffer[]>();
  // Walking chunks needs a moving offset; it stays local to this function.
  let offset = 8;
  while (offset < data.length) {
    const length = data.readUInt32BE(offset);
    const type = data.toString('ascii', offset + 4, offset + 8);
    chunks.set(type, [...(chunks.get(type) ?? []), data.subarray(offset + 8, offset + 8 + length)]);
    offset += 12 + length;
  }
  const header = chunks.get('IHDR')?.[0];
  if (!header) throw new Error('PNG has no header');
  const width = header.readUInt32BE(0);
  const height = header.readUInt32BE(4);
  const depth = header[8];
  const colourType = header[9];
  const interlace = header[12];
  const channels = colourType === 0 ? 1 : colourType === 2 ? 3 : colourType === 6 ? 4 : undefined;
  if (depth !== 8 || channels === undefined || interlace !== 0) {
    throw new Error(`Unsupported PNG (depth ${depth}, colour type ${colourType}, interlace ${interlace})`);
  }
  const raw = inflateSync(Buffer.concat(chunks.get('IDAT') ?? []));
  const stride = width * channels;
  const pixels = new Uint8ClampedArray(width * height * 4);
  const previous = new Uint8Array(stride);
  const current = new Uint8Array(stride);
  for (let row = 0; row < height; row++) {
    const filter = raw[row * (stride + 1)];
    const line = raw.subarray(row * (stride + 1) + 1, (row + 1) * (stride + 1));
    for (let index = 0; index < stride; index++) {
      const left = index >= channels ? (current[index - channels] ?? 0) : 0;
      const up = previous[index] ?? 0;
      const upLeft = index >= channels ? (previous[index - channels] ?? 0) : 0;
      const value = line[index] ?? 0;
      const predictor =
        filter === 0
          ? 0
          : filter === 1
            ? left
            : filter === 2
              ? up
              : filter === 3
                ? (left + up) >> 1
                : paeth(left, up, upLeft);
      current[index] = (value + predictor) & 255;
    }
    for (let column = 0; column < width; column++) {
      const target = (row * width + column) * 4;
      const grey = colourType === 0;
      pixels[target] = current[column * channels] ?? 0;
      pixels[target + 1] = current[column * channels + (grey ? 0 : 1)] ?? 0;
      pixels[target + 2] = current[column * channels + (grey ? 0 : 2)] ?? 0;
      pixels[target + 3] = colourType === 6 ? (current[column * channels + 3] ?? 255) : 255;
    }
    previous.set(current);
  }
  return { width, height, pixels };
};
