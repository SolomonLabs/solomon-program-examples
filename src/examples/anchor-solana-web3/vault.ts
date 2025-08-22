import type { ProgramAccount } from "@coral-xyz/anchor";
import { BN, Program } from "@coral-xyz/anchor";
import { Connection, PublicKey } from "@solana/web3.js";

import { config } from "../../config";
import type { Vault } from "../../programs/vault";
import { IDL } from "../../programs/vault";

/**
 * Represents the state of a vault program on Solana
 * Contains all the core configuration and access control information
 */
export interface VaultState {
    vaultTokenMint: PublicKey; // The mint address for vault tokens (shares)
    assetManagers: PublicKey[]; // Addresses authorized to manage vault assets
    roleManagers: PublicKey[]; // Addresses authorized to manage roles
    withdrawAddresses: PublicKey[]; // Addresses authorized to withdraw from vault
    admin: PublicKey; // The vault administrator address
    bump: number; // Program derived address bump seed
}

/**
 * Represents exchange rates for different assets in the vault
 * Used for calculating deposit and redemption values
 */
export interface ExchangeRate {
    asset: PublicKey; // The asset's mint address
    depositRate: BN; // Rate for depositing this asset (asset per vault token)
    redeemRate: BN; // Rate for redeeming this asset (asset per vault token)
}

/**
 * Fetches the current vault state from the Solana blockchain
 * @param vaultProgram - The initialized Anchor program instance
 * @returns Promise resolving to the vault state
 */
export async function getVaultState(vaultProgram: Program<Vault>): Promise<VaultState> {
    console.log("📋 Fetching vault state from blockchain...");
    const vaultAccounts = await vaultProgram.account.vaultState.all();

    if (vaultAccounts.length === 0) {
        throw new Error("No vault state found");
    }

    const vaultState = vaultAccounts[0].account;
    console.log(`✅ Found vault state with admin: ${vaultState.admin.toBase58()}`);

    return vaultState;
}

/**
 * Fetches all exchange rates configured in the vault
 * @param vaultProgram - The initialized Anchor program instance
 * @returns Promise resolving to array of exchange rate accounts
 */
export async function getExchangeRates(vaultProgram: Program<Vault>): Promise<ProgramAccount<ExchangeRate>[]> {
    console.log("💱 Fetching exchange rates from vault...");
    const exchangeRates = await vaultProgram.account.exchangeRate.all();
    console.log(`✅ Found ${exchangeRates.length} exchange rate(s) configured`);

    return exchangeRates;
}

/**
 * Calculates how many USDv tokens to receive in exchange for depositing a given token amount
 * This function handles different token decimals by normalizing to 9 decimals (USDv standard)
 *
 * @param tokenAmount - Amount of tokens being deposited (in token's native decimals)
 * @param tokenDecimals - Number of decimals the deposit token uses
 * @param depositRate - Rate from vault exchange rate (USDv per unit of deposit token, with 9 decimals)
 * @returns Amount of USDv tokens that will be received (with 9 decimals)
 *
 * Example:
 * - Depositing 100 USDC (6 decimals) with rate 1.0
 * - Returns 100 USDv (9 decimals)
 */
export function getDepositExchangeAmount(tokenAmount: BN, tokenDecimals: number, depositRate: BN): BN {
    // Normalize token amount to 9 decimals if needed
    // If token has fewer decimals than 9, multiply to scale up
    // If token has 9 decimals, no adjustment needed
    const adjustedAmount =
        tokenDecimals === 9 ? tokenAmount : tokenAmount.mul(new BN(10).pow(new BN(9 - tokenDecimals)));

    // Calculate USDv amount: (adjustedAmount * depositRate) / 10^9
    // Divide by 10^9 because deposit rate is stored with 9 decimal precision
    return adjustedAmount.mul(depositRate).div(new BN(10).pow(new BN(9)));
}

/**
 * Calculates how many collateral tokens to receive when redeeming USDv
 * This function handles different token decimals by converting from USDv (9 decimals) to target token decimals
 *
 * @param redeemAmount - Amount of USDv being redeemed (with 9 decimals)
 * @param tokenDecimals - Number of decimals the collateral token uses
 * @param redeemRate - Rate from vault exchange rate (collateral per USDv, with 9 decimals)
 * @returns Amount of collateral tokens that will be received (in token's native decimals)
 *
 * Example:
 * - Redeeming 100 USDv (9 decimals) for USDC with rate 1.0
 * - Returns 100 USDC (6 decimals)
 */
export function getRedeemExchangeAmount(redeemAmount: BN, tokenDecimals: number, redeemRate: BN): BN {
    // Calculate base collateral amount: (redeemAmount * redeemRate) / 10^9
    // Divide by 10^9 because redeem rate is stored with 9 decimal precision
    const collateral = redeemAmount.mul(redeemRate).div(new BN(10).pow(new BN(9)));

    // Adjust for target token decimals
    // If target token has fewer than 9 decimals, scale down
    // If target token has 9 or more decimals, no adjustment needed
    if (tokenDecimals < 9) {
        return collateral.div(new BN(10).pow(new BN(9 - tokenDecimals)));
    }
    return collateral;
}

/**
 * Complete example demonstrating how to interact with the Vault program
 * This function shows how to:
 * 1. Initialize a connection to the Solana blockchain
 * 2. Create an Anchor program instance for the Vault
 * 3. Fetch and display vault state information
 * 4. Retrieve and display exchange rate data
 */
export async function vaultExample(): Promise<void> {
    const usdcMintAddress = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
    const usdcDecimals = 6;
    const usdtMintAddress = new PublicKey("Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB");
    const usdtDecimals = 6;

    console.log("\n🏦 === VAULT PROGRAM EXAMPLE ===");
    console.log("Demonstrating how to interact with the Solomon Vault program\n");

    try {
        // Initialize connection to Solana blockchain
        console.log(`🔗 Connecting to Solana RPC: ${config.solanaRpcUrl}`);
        const connection = new Connection(config.solanaRpcUrl);

        // Create Anchor program instance for the Vault program
        const vaultProgram = new Program<Vault>(IDL as Vault, {
            connection
        });
        console.log(`📦 Vault program ID: ${vaultProgram.programId.toBase58()}\n`);

        // Fetch and display vault state
        const vaultState = await getVaultState(vaultProgram);
        console.log("📊 VAULT STATE DETAILS:");
        console.log(`   Vault Token Mint: ${vaultState.vaultTokenMint.toBase58()}`);
        console.log(`   Admin: ${vaultState.admin.toBase58()}`);
        console.log(`   Asset Managers (${vaultState.assetManagers.length}):`);
        vaultState.assetManagers.forEach((manager, i) => {
            console.log(`     ${i + 1}. ${manager.toBase58()}`);
        });
        console.log(`   Role Managers (${vaultState.roleManagers.length}):`);
        vaultState.roleManagers.forEach((manager, i) => {
            console.log(`     ${i + 1}. ${manager.toBase58()}`);
        });
        console.log(`   Withdraw Addresses (${vaultState.withdrawAddresses.length}):`);
        vaultState.withdrawAddresses.forEach((addr, i) => {
            console.log(`     ${i + 1}. ${addr.toBase58()}`);
        });
        console.log(`   PDA Bump: ${vaultState.bump}\n`);

        // Fetch and display exchange rates
        const exchangeRates = await getExchangeRates(vaultProgram);
        if (exchangeRates.length > 0) {
            console.log("💰 EXCHANGE RATES:");
            exchangeRates.forEach((rate, i) => {
                let label = "Unknown";

                if (rate.account.asset.equals(usdcMintAddress)) {
                    label = "USDC";
                } else if (rate.account.asset.equals(usdtMintAddress)) {
                    label = "USDT";
                }

                console.log(`   Asset ${i + 1}:`);
                console.log(`     Mint: ${rate.account.asset.toBase58()} (${label})`);
                console.log(`     Deposit Rate: ${rate.account.depositRate.toString()}`);
                console.log(`     Redeem Rate: ${rate.account.redeemRate.toString()}`);
            });

            // Demonstrate exchange calculations with real exchange rates
            console.log("\n🔄 EXCHANGE CALCULATION EXAMPLES:");

            let usdcExchangeRate: ExchangeRate | undefined;
            let usdtExchangeRate: ExchangeRate | undefined;

            for (let i = 0, len = exchangeRates.length; i < len; i++) {
                const exchangeRate = exchangeRates[i].account;

                if (exchangeRate.asset.equals(usdcMintAddress)) {
                    usdcExchangeRate = exchangeRate;
                } else if (exchangeRate.asset.equals(usdtMintAddress)) {
                    usdtExchangeRate = exchangeRate;
                }
            }

            if (!usdcExchangeRate || !usdtExchangeRate) {
                throw new Error("Couldn't find USDC and/or USDT exchange rates");
            }

            // Example deposit calculations for different token types
            console.log("   DEPOSIT EXAMPLES (Token → USDv):");

            // Example 1: USDC (6 decimals) deposit
            const usdcDepositAmount = new BN("100000000"); // 100 USDC (6 decimals)

            const usdvFromUsdc = getDepositExchangeAmount(
                usdcDepositAmount,
                usdcDecimals,
                usdcExchangeRate.depositRate
            );
            console.log(`     100 USDC (6 decimals) → ${(usdvFromUsdc.toNumber() / 1e9).toFixed(4)} USDv`);

            // Example 2: USDT (6 decimals) deposit
            const usdtDepositAmount = new BN("50000000"); // 50 USDT (6 decimals)
            const usdvFromUsdt = getDepositExchangeAmount(
                usdtDepositAmount,
                usdtDecimals,
                usdtExchangeRate.depositRate
            );
            console.log(`     50 USDT (6 decimals) → ${(usdvFromUsdt.toNumber() / 1e9).toFixed(4)} USDv`);

            console.log("\n   REDEEM EXAMPLES (USDv → Token):");

            // Example redeem calculations
            const redeemAmount = new BN("100000000000"); // 100 USDv (9 decimals)

            // Example 1: Redeem for USDC (6 decimals)
            const usdcFromRedeem = getRedeemExchangeAmount(redeemAmount, usdcDecimals, usdcExchangeRate.redeemRate);
            console.log(`     100 USDv → ${(usdcFromRedeem.toNumber() / 1e6).toFixed(4)} USDC (6 decimals)`);

            // Example 2: Redeem for USDT (6 decimals)
            const usdtFromRedeem = getRedeemExchangeAmount(redeemAmount, usdtDecimals, usdtExchangeRate.redeemRate);
            console.log(`     100 USDv → ${(usdtFromRedeem.toNumber() / 1e6).toFixed(4)} USDT (6 decimals)`);
        } else {
            console.log("💰 No exchange rates configured yet");
            console.log("\n🔄 EXCHANGE CALCULATION EXAMPLES:");
            console.log("   (Skipped - no exchange rates available for demonstration)");
        }

        console.log("\n✅ Vault example completed successfully!");
    } catch (error) {
        console.error("\n❌ Error in vault example:", error);
        throw error;
    }
}
