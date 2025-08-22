/**
 * Minimal decoder utilities for Solana account data
 */

export function decodeU8(data: Uint8Array, offset: number): [number, number] {
    if (offset + 1 > data.length) {
        throw new Error(`Insufficient data for U8 at offset ${offset}`);
    }
    return [data[offset], offset + 1];
}

export function decodeU16(data: Uint8Array, offset: number): [number, number] {
    if (offset + 2 > data.length) {
        throw new Error(`Insufficient data for U16 at offset ${offset}`);
    }
    const view = new DataView(data.buffer, data.byteOffset + offset, 2);
    return [view.getUint16(0, true), offset + 2]; // little-endian
}

export function decodeU32(data: Uint8Array, offset: number): [number, number] {
    if (offset + 4 > data.length) {
        throw new Error(`Insufficient data for U32 at offset ${offset}`);
    }
    const view = new DataView(data.buffer, data.byteOffset + offset, 4);
    return [view.getUint32(0, true), offset + 4]; // little-endian
}

export function decodeU64(data: Uint8Array, offset: number): [bigint, number] {
    if (offset + 8 > data.length) {
        throw new Error(`Insufficient data for U64 at offset ${offset}`);
    }
    const view = new DataView(data.buffer, data.byteOffset + offset, 8);
    return [view.getBigUint64(0, true), offset + 8]; // little-endian
}

export function decodeAddress(data: Uint8Array, offset: number): [Uint8Array, number] {
    if (offset + 32 > data.length) {
        throw new Error(`Insufficient data for Address at offset ${offset}`);
    }
    return [data.slice(offset, offset + 32), offset + 32];
}

export function decodeFixedBytes(data: Uint8Array, offset: number, size: number): [Uint8Array, number] {
    if (offset + size > data.length) {
        throw new Error(`Insufficient data for FixedBytes(${size}) at offset ${offset}`);
    }
    return [data.slice(offset, offset + size), offset + size];
}

export function decodeVector<T>(
    data: Uint8Array,
    offset: number,
    decodeElement: (data: Uint8Array, offset: number) => [T, number]
): [T[], number] {
    // Read 4-byte length prefix (little-endian)
    if (offset + 4 > data.length) {
        throw new Error(`Insufficient data for Vector length at offset ${offset}`);
    }

    const view = new DataView(data.buffer, data.byteOffset + offset, 4);
    const length = view.getUint32(0, true);
    offset += 4;

    const items: T[] = [];
    for (let i = 0; i < length; i++) {
        const [item, newOffset] = decodeElement(data, offset);
        items.push(item);
        offset = newOffset;
    }

    return [items, offset];
}

export function decodeVectorAddress(data: Uint8Array, offset: number): [Uint8Array[], number] {
    return decodeVector(data, offset, decodeAddress);
}

export function decodeOption<T>(
    data: Uint8Array,
    offset: number,
    decodeInner: (data: Uint8Array, offset: number) => [T, number]
): [T | null, number] {
    if (offset + 1 > data.length) {
        throw new Error(`Insufficient data for Option discriminant at offset ${offset}`);
    }

    const discriminant = data[offset];
    if (discriminant === 0) {
        // None variant
        return [null, offset + 1];
    } else if (discriminant === 1) {
        // Some variant
        return decodeInner(data, offset + 1);
    } else {
        throw new Error(`Invalid Option discriminant: ${discriminant}`);
    }
}

export function skipDiscriminator(data: Uint8Array, size: number = 8): Uint8Array {
    if (data.length < size) {
        throw new Error(`Data too short to skip discriminator of size ${size}`);
    }
    return data.slice(size);
}
