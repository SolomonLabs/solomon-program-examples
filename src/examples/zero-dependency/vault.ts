/**
 * Native Vault Program Example - Optimized with PDA derivation
 * Demonstrates how to interact with the Solomon Vault program using PDAs and getAccountInfo
 */

import { base58Decode, base58Encode, findProgramAddress } from "./crypto";
import { decodeAddress, decodeFixedBytes, decodeU64, decodeVectorAddress, skipDiscriminator } from "./decoder";
import { SolanaRPC } from "./fetch";
import type { Config, ExchangeRateData, VaultStateData } from "./interfaces";

// Known mint addresses and decimals
const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const USDC_DECIMALS = 6;
const USDT_MINT = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";
const USDT_DECIMALS = 6;

/**
 * Decodes vault state data from raw bytes
 */
export function decodeVaultState(data: string): VaultStateData {
    const bytes = Buffer.from(data, "base64");
    const dataWithoutDiscriminator = skipDiscriminator(bytes);

    let offset = 0;

    // Decode vault token mint (32 bytes)
    const [vaultTokenMintBytes, newOffset1] = decodeAddress(dataWithoutDiscriminator, offset);
    const vaultTokenMint = base58Encode(vaultTokenMintBytes);
    offset = newOffset1;

    // Decode asset managers vector
    const [assetManagerBytes, newOffset2] = decodeVectorAddress(dataWithoutDiscriminator, offset);
    const assetManagers = assetManagerBytes.map((bytes) => base58Encode(bytes));
    offset = newOffset2;

    // Decode role managers vector
    const [roleManagerBytes, newOffset3] = decodeVectorAddress(dataWithoutDiscriminator, offset);
    const roleManagers = roleManagerBytes.map((bytes) => base58Encode(bytes));
    offset = newOffset3;

    // Decode withdraw addresses vector
    const [withdrawAddressBytes, newOffset4] = decodeVectorAddress(dataWithoutDiscriminator, offset);
    const withdrawAddresses = withdrawAddressBytes.map((bytes) => base58Encode(bytes));
    offset = newOffset4;

    // Decode admin (32 bytes)
    const [adminBytes, newOffset5] = decodeAddress(dataWithoutDiscriminator, offset);
    const admin = base58Encode(adminBytes);
    offset = newOffset5;

    // Decode bump (1 byte)
    const [bumpBytes, _newOffset6] = decodeFixedBytes(dataWithoutDiscriminator, offset, 1);
    const bump = bumpBytes[0];

    return {
        vaultTokenMint,
        assetManagers,
        roleManagers,
        withdrawAddresses,
        admin,
        bump
    };
}

/**
 * Decodes exchange rate data from raw bytes
 */
export function decodeExchangeRate(data: string): ExchangeRateData {
    const bytes = Buffer.from(data, "base64");
    const dataWithoutDiscriminator = skipDiscriminator(bytes);

    let offset = 0;

    // Decode asset (32 bytes)
    const [assetBytes, newOffset1] = decodeAddress(dataWithoutDiscriminator, offset);
    const asset = base58Encode(assetBytes);
    offset = newOffset1;

    // Decode deposit rate (8 bytes)
    const [depositRate, newOffset2] = decodeU64(dataWithoutDiscriminator, offset);
    offset = newOffset2;

    // Decode redeem rate (8 bytes)
    const [redeemRate, _newOffset3] = decodeU64(dataWithoutDiscriminator, offset);

    return {
        asset,
        depositRate,
        redeemRate
    };
}

/**
 * Derives the PDA for the vault state account
 */
export async function getVaultStatePDA(vaultProgramId: string): Promise<string> {
    const programIdBytes = base58Decode(vaultProgramId);
    const seeds = [Buffer.from("vault-state")];

    const [pda] = await findProgramAddress(seeds, programIdBytes);
    return base58Encode(pda);
}

/**
 * Derives the PDA for an exchange rate account for a specific asset
 */
export async function getExchangeRatePDA(vaultProgramId: string, assetMint: string): Promise<string> {
    const programIdBytes = base58Decode(vaultProgramId);
    const assetMintBytes = base58Decode(assetMint);
    const seeds = [Buffer.from("exchange-rate"), Buffer.from(assetMintBytes)];

    const [pda] = await findProgramAddress(seeds, programIdBytes);
    return base58Encode(pda);
}

/**
 * Fetches vault state from the blockchain using the derived PDA
 */
export async function getVaultState(rpc: SolanaRPC, vaultProgramId: string): Promise<VaultStateData> {
    console.log("🔋 Fetching vault state from blockchain...");

    const vaultStatePDA = await getVaultStatePDA(vaultProgramId);
    console.log(`   Vault state PDA: ${vaultStatePDA}`);

    const accountInfo = await rpc.getAccountInfo(vaultStatePDA);
    if (!accountInfo?.data) {
        throw new Error(`Vault state not found at PDA: ${vaultStatePDA}`);
    }

    const vaultState = decodeVaultState(accountInfo.data[0]);
    console.log(`✅ Found vault state with admin: ${vaultState.admin}`);

    return vaultState;
}

/**
 * Fetches a specific exchange rate from the blockchain using the derived PDA
 */
export async function getExchangeRate(
    rpc: SolanaRPC,
    vaultProgramId: string,
    assetMint: string
): Promise<ExchangeRateData | null> {
    try {
        const exchangeRatePDA = await getExchangeRatePDA(vaultProgramId, assetMint);
        console.log(`   Fetching exchange rate for ${assetMint} at PDA: ${exchangeRatePDA}`);

        const accountInfo = await rpc.getAccountInfo(exchangeRatePDA);
        if (!accountInfo?.data) {
            console.log(`   No exchange rate found for asset: ${assetMint}`);
            return null;
        }

        return decodeExchangeRate(accountInfo.data[0]);
    } catch (error) {
        console.log(`   Error fetching exchange rate for ${assetMint}:`, error);
        return null;
    }
}

/**
 * Fetches multiple exchange rates for known assets
 */
export async function getExchangeRates(rpc: SolanaRPC, vaultProgramId: string): Promise<ExchangeRateData[]> {
    console.log("💱 Fetching exchange rates from vault...");

    const knownAssets = [USDC_MINT, USDT_MINT];
    const exchangeRates: ExchangeRateData[] = [];

    for (const assetMint of knownAssets) {
        const exchangeRate = await getExchangeRate(rpc, vaultProgramId, assetMint);
        if (exchangeRate) {
            exchangeRates.push(exchangeRate);
        }
    }

    console.log(`✅ Found ${exchangeRates.length} exchange rate(s) configured`);
    return exchangeRates;
}

/**
 * Calculates USDv amount from token deposit
 */
export function getDepositExchangeAmount(tokenAmount: bigint, tokenDecimals: number, depositRate: bigint): bigint {
    // Normalize to 9 decimals if needed
    const adjustedAmount = tokenDecimals === 9 ? tokenAmount : tokenAmount * 10n ** BigInt(9 - tokenDecimals);

    // Calculate USDv amount
    return (adjustedAmount * depositRate) / 10n ** 9n;
}

/**
 * Calculates token amount from USDv redemption
 */
export function getRedeemExchangeAmount(redeemAmount: bigint, tokenDecimals: number, redeemRate: bigint): bigint {
    // Calculate base collateral amount
    const collateral = (redeemAmount * redeemRate) / 10n ** 9n;

    // Adjust for target token decimals
    if (tokenDecimals < 9) {
        return collateral / 10n ** BigInt(9 - tokenDecimals);
    }
    return collateral;
}

/**
 * Complete native vault example using PDA derivation
 */
export async function vaultExample(config: Config): Promise<void> {
    console.log("\n🦉 === VAULT PROGRAM NATIVE EXAMPLE (OPTIMIZED) ===");
    console.log("Demonstrating how to interact with Solomon Vault using PDA derivation\n");

    try {
        // Initialize RPC client
        console.log(`🔗 Connecting to Solana RPC: ${config.solanaRpcUrl}`);
        const rpc = new SolanaRPC(config.solanaRpcUrl);

        console.log(`📦 Vault program ID: ${config.vaultProgramId}\n`);

        // Fetch and display vault state using PDA
        const vaultState = await getVaultState(rpc, config.vaultProgramId);
        console.log("📊 VAULT STATE DETAILS:");
        console.log(`   Vault Token Mint: ${vaultState.vaultTokenMint}`);
        console.log(`   Admin: ${vaultState.admin}`);
        console.log(`   Asset Managers (${vaultState.assetManagers.length}):`);
        vaultState.assetManagers.forEach((manager, i) => {
            console.log(`     ${i + 1}. ${manager}`);
        });
        console.log(`   Role Managers (${vaultState.roleManagers.length}):`);
        vaultState.roleManagers.forEach((manager, i) => {
            console.log(`     ${i + 1}. ${manager}`);
        });
        console.log(`   Withdraw Addresses (${vaultState.withdrawAddresses.length}):`);
        vaultState.withdrawAddresses.forEach((addr, i) => {
            console.log(`     ${i + 1}. ${addr}`);
        });
        console.log(`   PDA Bump: ${vaultState.bump}\n`);

        // Fetch exchange rates for known assets using PDAs
        const exchangeRates = await getExchangeRates(rpc, config.vaultProgramId);

        if (exchangeRates.length > 0) {
            console.log("💰 EXCHANGE RATES:");
            exchangeRates.forEach((rate, i) => {
                let label = "Unknown";

                if (rate.asset === USDC_MINT) {
                    label = "USDC";
                } else if (rate.asset === USDT_MINT) {
                    label = "USDT";
                }

                console.log(`   Asset ${i + 1}:`);
                console.log(`     Mint: ${rate.asset} (${label})`);
                console.log(`     Deposit Rate: ${rate.depositRate.toString()}`);
                console.log(`     Redeem Rate: ${rate.redeemRate.toString()}`);
            });

            // Demonstrate exchange calculations
            console.log("\n🔄 EXCHANGE CALCULATION EXAMPLES:");

            const usdcRate = exchangeRates.find((r) => r.asset === USDC_MINT);
            const usdtRate = exchangeRates.find((r) => r.asset === USDT_MINT);

            if (usdcRate && usdtRate) {
                console.log("   DEPOSIT EXAMPLES (Token → USDv):");

                // USDC deposit example
                const usdcDepositAmount = 100000000n; // 100 USDC (6 decimals)
                const usdvFromUsdc = getDepositExchangeAmount(usdcDepositAmount, USDC_DECIMALS, usdcRate.depositRate);
                console.log(`     100 USDC (6 decimals) → ${Number(usdvFromUsdc) / 1e9} USDv`);

                // USDT deposit example
                const usdtDepositAmount = 50000000n; // 50 USDT (6 decimals)
                const usdvFromUsdt = getDepositExchangeAmount(usdtDepositAmount, USDT_DECIMALS, usdtRate.depositRate);
                console.log(`     50 USDT (6 decimals) → ${Number(usdvFromUsdt) / 1e9} USDv`);

                console.log("\n   REDEEM EXAMPLES (USDv → Token):");

                const redeemAmount = 100000000000n; // 100 USDv (9 decimals)

                // Redeem for USDC
                const usdcFromRedeem = getRedeemExchangeAmount(redeemAmount, USDC_DECIMALS, usdcRate.redeemRate);
                console.log(`     100 USDv → ${Number(usdcFromRedeem) / 1e6} USDC (6 decimals)`);

                // Redeem for USDT
                const usdtFromRedeem = getRedeemExchangeAmount(redeemAmount, USDT_DECIMALS, usdtRate.redeemRate);
                console.log(`     100 USDv → ${Number(usdtFromRedeem) / 1e6} USDT (6 decimals)`);
            } else {
                console.log("   (Skipped - USDC/USDT exchange rates not found)");
            }
        } else {
            console.log("💰 No exchange rates configured yet");
            console.log("\n🔄 EXCHANGE CALCULATION EXAMPLES:");
            console.log("   (Skipped - no exchange rates available for demonstration)");
        }

        console.log("\n✅ Native vault example completed successfully!");
    } catch (error) {
        console.error("\n❌ Error in native vault example:", error);
        throw error;
    }
}
