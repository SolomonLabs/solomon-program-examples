/**
 * Minimal crypto utilities for Solana program address derivation
 */

import { createHash } from "node:crypto";

const PROGRAM_DERIVED_ADDRESS_BYTES = new Uint8Array([
    80, 114, 111, 103, 114, 97, 109, 68, 101, 114, 105, 118, 101, 100, 65, 100, 100, 114, 101, 115, 115
]);

export async function sha256(data: Uint8Array): Promise<Uint8Array> {
    return new Uint8Array(createHash("sha256").update(data).digest());
}

export function isValidEd25519Point(bytes: Uint8Array, zip215 = false): boolean {
    if (bytes.length !== 32) return false;

    // 1 bit: sign of x → mask it out
    // Extract sign bit and y coordinate
    const yBytes = Uint8Array.from(bytes); // don't mutate caller's buffer
    const signX = (yBytes[31] & 0x80) !== 0; // x_0 bit (sign of x)
    yBytes[31] &= 0x7f; // clear sign bit

    // Ed25519 prime: 2^255 - 19
    const ED25519_PRIME = 2n ** 255n - 19n;

    // Convert bytes to big integer (little-endian)
    let y = 0n;
    for (let i = 0; i < 32; i++) {
        y |= BigInt(yBytes[i]) << (8n * BigInt(i));
    }

    // Different validation rules for y coordinate
    if (y === 0n) {
        // y=0 is always allowed
    } else {
        if (zip215) {
            // ZIP-215: y must be < 2^255 (allows non-canonical encodings)
            const MASK = (1n << 255n) - 1n;
            if (y > MASK) return false;
        } else {
            // RFC 8032: y must be < p (requires canonical encoding)
            if (y >= ED25519_PRIME) return false;
        }
    }

    // Ed25519 curve parameter d = -121665/121666 mod p
    const d = (-121665n * modInverse(121666n, ED25519_PRIME) + ED25519_PRIME) % ED25519_PRIME;

    const y2 = (y % ED25519_PRIME) ** 2n % ED25519_PRIME;
    const u = (y2 - 1n + ED25519_PRIME) % ED25519_PRIME;
    const v = (d * y2 + 1n) % ED25519_PRIME;

    const { isValid, value: xCandidate } = uvRatio(u, v, ED25519_PRIME);
    if (!isValid) return false;

    let x = xCandidate;
    if (!zip215 && x === 0n && signX) return false;

    const xIsOdd = (x & 1n) === 1n;
    if (xIsOdd !== signX) x = ED25519_PRIME - x;

    return true;
}

function uvRatio(u: bigint, v: bigint, p: bigint): { isValid: boolean; value: bigint } {
    try {
        const vInv = modInverse(v, p);
        const x2 = (u * vInv) % p;

        if (!isQuadraticResidue(x2, p)) return { isValid: false, value: 0n };

        const x = modSqrt(x2, p);
        return { isValid: true, value: x };
    } catch {
        return { isValid: false, value: 0n };
    }
}

/**
 * Computes modular inverse using extended Euclidean algorithm
 */
function modInverse(a: bigint, m: bigint): bigint {
    if (a < 0n) a = ((a % m) + m) % m;
    let [oldR, r] = [a, m];
    let [oldS, s] = [1n, 0n];
    while (r !== 0n) {
        const quotient = oldR / r;
        [oldR, r] = [r, oldR - quotient * r];
        [oldS, s] = [s, oldS - quotient * s];
    }
    if (oldR > 1n) throw new Error("Not invertible");
    return oldS < 0n ? oldS + m : oldS;
}

/**
 * Square root modulo p for p ≡ 5 (mod 8) using the formula from RFC 8032
 */
function modSqrt(a: bigint, p: bigint): bigint {
    if (a === 0n) return 0n;

    // Compute candidate root x = a^((p+3)/8) mod p
    let x = modPow(a, (p + 3n) / 8n, p);

    // Check if x^2 = a (mod p)
    if ((x * x) % p === a % p) {
        return x;
    }

    // If x^2 = -a (mod p), then x * 2^((p-1)/4) is a square root
    if ((x * x) % p === (p - a) % p) {
        x = (x * modPow(2n, (p - 1n) / 4n, p)) % p;
        return x;
    }

    // No square root exists
    throw new Error("No square root exists");
}

/**
 * Checks if a number is a quadratic residue mod p using Legendre symbol
 */
function isQuadraticResidue(a: bigint, p: bigint): boolean {
    if (a === 0n) return true;
    return modPow(a, (p - 1n) / 2n, p) === 1n;
}

/**
 * Modular exponentiation
 */
function modPow(base: bigint, exp: bigint, mod: bigint): bigint {
    let result = 1n;
    base = base % mod;
    while (exp > 0n) {
        if (exp % 2n === 1n) {
            result = (result * base) % mod;
        }
        exp = exp >> 1n;
        base = (base * base) % mod;
    }
    return result;
}

export async function findProgramAddress(seeds: Uint8Array[], programId: Uint8Array): Promise<[Uint8Array, number]> {
    if (programId.length !== 32) {
        throw new Error("Program ID must be 32 bytes");
    }

    // Pre-allocate buffer
    const totalSeedLength = seeds.reduce((sum, seed) => sum + seed.length, 0);
    const seedsBuffer = new Uint8Array(totalSeedLength + 1 + 32 + 21);

    // Copy seeds
    let offset = 0;
    for (const seed of seeds) {
        seedsBuffer.set(seed, offset);
        offset += seed.length;
    }

    const nonceOffset = offset;
    offset += 1; // nonce position

    // Copy program ID
    seedsBuffer.set(programId, offset);
    offset += 32;

    // Copy program derived address bytes
    seedsBuffer.set(PROGRAM_DERIVED_ADDRESS_BYTES, offset);

    // Try nonces from 255 down to 0
    for (let nonce = 255; nonce >= 0; nonce--) {
        seedsBuffer[nonceOffset] = nonce;

        const hash = await sha256(seedsBuffer);

        // Program addresses must be off-curve
        if (!isValidEd25519Point(hash)) {
            return [hash, nonce];
        }
    }

    throw new Error("Unable to find a viable program address nonce");
}

export function base58Decode(str: string): Uint8Array {
    const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
    const base = 58n;

    let num = 0n;
    for (let i = 0, len = str.length; i < len; i++) {
        const char = str[i];
        const index = alphabet.indexOf(char);
        if (index === -1) {
            throw new Error(`Invalid base58 character: ${char}`);
        }
        num = num * base + BigInt(index);
    }

    // Convert to bytes
    const bytes: number[] = [];
    while (num > 0n) {
        bytes.unshift(Number(num % 256n));
        num = num / 256n;
    }

    // Handle leading '1's (zeros)
    for (let i = 0; i < str.length && str[i] === "1"; i++) {
        bytes.unshift(0);
    }

    return new Uint8Array(bytes);
}

export function base58Encode(bytes: Uint8Array): string {
    const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

    // Convert bytes to big integer
    let num = 0n;
    for (let i = 0, len = bytes.length; i < len; i++) {
        num = num * 256n + BigInt(bytes[i]);
    }

    // Convert to base58
    let result = "";
    while (num > 0n) {
        const remainder = num % 58n;
        result = alphabet[Number(remainder)] + result;
        num = num / 58n;
    }

    // Handle leading zeros
    for (let i = 0; i < bytes.length && bytes[i] === 0; i++) {
        result = `1${result}`;
    }

    return result || "1";
}
