/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Simple RPC client for Solana blockchain using native fetch
 */

export interface AccountInfo {
    data: string | null; // base64 encoded
    executable: boolean;
    lamports: number;
    owner: string;
    rentEpoch: number;
}

export interface MintInfo {
    decimals: number;
    isInitialized: boolean;
    mintAuthority: string | null;
    supply: string;
}

export interface ProgramAccount {
    pubkey: string;
    account: AccountInfo;
}

export class SolanaRPC {
    constructor(private readonly rpcUrl: string) {}

    private async rpcCall(method: string, params: unknown[]): Promise<any> {
        const response = await fetch(this.rpcUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                jsonrpc: "2.0",
                id: Math.floor(Math.random() * 1000000),
                method,
                params
            })
        });

        if (!response.ok) {
            throw new Error(`RPC request failed: ${response.status} ${response.statusText}`);
        }

        const data = (await response.json()) as Record<string, unknown>;
        if (data && "error" in data && data.error) {
            throw new Error(`RPC error: ${(data.error as any).message}`);
        }
        return data.result;
    }

    async getAccountInfo(address: string): Promise<AccountInfo | null> {
        const result = await this.rpcCall("getAccountInfo", [address, { encoding: "base64" }]);
        return result?.value || null;
    }

    async getProgramAccounts(programId: string, filters?: any[]): Promise<ProgramAccount[]> {
        const params: any[] = [programId];
        if (filters && filters.length > 0) {
            params.push({
                encoding: "base64",
                filters
            });
        } else {
            params.push({ encoding: "base64" });
        }

        const result = await this.rpcCall("getProgramAccounts", params);
        console.log(result);
        return result || [];
    }

    async getMintInfo(mintAddress: string): Promise<MintInfo> {
        const accountInfo = await this.getAccountInfo(mintAddress);
        if (!accountInfo?.data) {
            throw new Error(`Mint account not found: ${mintAddress}`);
        }

        // Decode mint data (simplified)
        const data = Buffer.from(accountInfo.data[0], "base64");

        // SPL Token mint layout: [mintAuthority(36), supply(8), decimals(1), isInitialized(1), freezeAuthority(36)]
        const decimals = data[44]; // byte 44 is decimals
        const isInitialized = data[45] === 1; // byte 45 is isInitialized flag

        // Supply is at bytes 36-43 (8 bytes, little endian)
        const supplyBuffer = data.slice(36, 44);
        let supply = 0n;
        for (let i = 0; i < 8; i++) {
            supply += BigInt(supplyBuffer[i]) << (BigInt(i) * 8n);
        }

        // Mint authority at bytes 0-31 (check if all zeros for null)
        const mintAuthorityBytes = data.slice(4, 36); // Skip the first 4 bytes (option flag)
        const hasMintAuthority = data[0] === 1;
        const mintAuthority = hasMintAuthority ? this.bytesToBase58(mintAuthorityBytes) : null;

        return {
            decimals,
            isInitialized,
            mintAuthority,
            supply: supply.toString()
        };
    }

    private bytesToBase58(bytes: Uint8Array): string {
        // Simple base58 encoding (you might want to use a proper base58 library)
        const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
        let result = "";

        // Convert bytes to big integer
        let num = 0n;
        for (let i = 0, len = bytes.length; i < len; i++) {
            num = num * 256n + BigInt(bytes[i]);
        }

        // Convert to base58
        while (num > 0n) {
            const remainder = num % 58n;
            result = alphabet[Number(remainder)] + result;
            num = num / 58n;
        }

        // Handle leading zeros
        for (let i = 0; i < bytes.length && bytes[i] === 0; i++) {
            result = `1${result}`;
        }

        return result;
    }
}
