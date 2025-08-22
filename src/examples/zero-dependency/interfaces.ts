/**
 * Type definitions for Solana program states
 */

export interface VaultStateData {
    vaultTokenMint: string; // base58 address
    assetManagers: string[]; // base58 addresses
    roleManagers: string[]; // base58 addresses
    withdrawAddresses: string[]; // base58 addresses
    admin: string; // base58 address
    bump: number; // u8
}

export interface ExchangeRateData {
    asset: string; // base58 address
    depositRate: bigint; // u64
    redeemRate: bigint; // u64
}

export interface StakeVaultStateData {
    admin: string; // base58 address
    depositToken: string; // base58 address
    vestingAmount: bigint; // u64
    totalAssets: bigint; // u64
    minShares: bigint; // u64
    lastDistributionTime: number; // u32 (unix timestamp)
    cooldown: number; // u32 (seconds)
    vestingPeriod: number; // u32 (seconds)
    bump: number; // u8
    rewarders: string[]; // base58 addresses
}

export interface Config {
    solanaRpcUrl: string;
    vaultProgramId: string;
    stakeProgramId: string;
}
