import { BN, Program } from "@coral-xyz/anchor";
import { getMint } from "@solana/spl-token";
import { Connection, PublicKey } from "@solana/web3.js";

import { config } from "../../config";
import type { Stake } from "../../programs/stake";
import { IDL } from "../../programs/stake";

/**
 * Represents the state of a stake vault program on Solana
 * This contains all configuration and current state for the staking mechanism
 */
export interface StakeVaultState {
    admin: PublicKey; // The stake vault administrator
    depositToken: PublicKey; // Token that can be deposited for staking, i.e. USDv
    vestingAmount: BN; // Amount of tokens currently vesting
    totalAssets: BN; // Total assets of `depositToken` managed by the stake vault
    minShares: BN; // Minimum shares required for operations
    lastDistributionTime: number; // Unix timestamp of last reward distribution
    cooldown: number; // Cooldown period in seconds for withdrawals
    vestingPeriod: number; // Vesting period in seconds for rewards (USDv yield)
    bump: number; // Program derived address bump seed
    rewarders: PublicKey[]; // Addresses authorized to distribute rewards (USDv yield)
}

/**
 * Generates the Program Derived Address (PDA) for the stake vault state
 * @param stakeProgram - The initialized Anchor program instance
 * @param salt - Unique salt bytes to differentiate multiple vaults
 * @returns The PDA for the stake vault state account
 */
export function getStakeVaultPDA(stakeProgram: Program<Stake>, salt: Uint8Array): PublicKey {
    const [stakeVaultStatePDA] = PublicKey.findProgramAddressSync(
        [Buffer.from("vault-state"), Buffer.from(salt)],
        stakeProgram.programId
    );

    return stakeVaultStatePDA;
}

/**
 * Fetches the current stake vault state from the blockchain
 * @param stakeProgram - The initialized Anchor program instance
 * @param salt - Salt used to derive the vault PDA
 * @returns Promise resolving to the stake vault state
 */
export async function getStakeVaultState(stakeProgram: Program<Stake>, salt: Uint8Array): Promise<StakeVaultState> {
    console.log("📋 Fetching stake vault state from blockchain...");
    const stakeVaultStatePDA = getStakeVaultPDA(stakeProgram, salt);
    console.log(`   Stake vault PDA: ${stakeVaultStatePDA.toBase58()}`);

    const vaultState = await stakeProgram.account.vaultState.fetch(stakeVaultStatePDA);
    console.log("✅ Successfully fetched stake vault state");

    return vaultState;
}

/**
 * Generates the PDA for the staking token (shares) mint (sUSDv)
 * @param stakeProgram - The initialized Anchor program instance
 * @param salt - Salt used to derive the vault PDA
 * @returns The PDA for the staking token mint
 */
export function getStakingToken(stakeProgram: Program<Stake>, salt: Uint8Array): PublicKey {
    const stakeVaultStatePDA = getStakeVaultPDA(stakeProgram, salt);

    const [stakingTokenPDA] = PublicKey.findProgramAddressSync(
        [Buffer.from("staking-token"), stakeVaultStatePDA.toBuffer()],
        stakeProgram.programId
    );

    return stakingTokenPDA;
}

/**
 * Calculates the amount of deposit tokens (USDv) that are still vesting (not yet fully distributed)
 * This affects the share-to-asset conversion rate
 * @param vestingAmount - Total amount that was set to vest
 * @param lastDistributionTime - Unix timestamp when vesting started
 * @param vestingPeriod - Duration of vesting period in seconds
 * @returns Amount still vesting (decreases linearly over time)
 */
export function getUnvestedAmount(vestingAmount: BN, lastDistributionTime: number, vestingPeriod: number): BN {
    // No vesting if amount is zero
    if (vestingAmount.eq(new BN(0))) {
        return new BN(0);
    }

    const now = new Date().getTime() / 1000;
    const timePassed = now - lastDistributionTime;

    // If vesting period is complete, no unvested amount remains
    if (timePassed >= vestingPeriod) {
        return new BN(0);
    }

    // Calculate remaining unvested amount (linear decrease over time)
    const remainingTime = vestingPeriod - timePassed;
    return new BN(remainingTime).mul(vestingAmount).div(new BN(vestingPeriod));
}

/**
 * Converts an asset (USDv) amount to equivalent shares (sUSDv) in the staking vault
 * Uses the vault's current exchange rate based on total assets and shares
 * @param assetAmount - Amount of deposit tokens to convert
 * @param totalAssets - Total assets in the vault
 * @param unvestedAmount - Amount of assets still vesting
 * @param totalSupply - Total supply of staking tokens (shares)
 * @returns Equivalent amount in staking token shares
 */
export function convertToShares(assetAmount: BN, totalAssets: BN, unvestedAmount: BN, totalSupply: BN): BN {
    // If no assets in vault yet, 1:1 conversion
    if (totalAssets.eq(new BN(0))) {
        return assetAmount;
    }

    // Calculate effective assets (excluding unvested rewards)
    const totalAssetsLessVested = totalAssets.sub(unvestedAmount);

    // shares = (assetAmount * totalSupply) / effectiveAssets
    return assetAmount.mul(totalSupply).div(totalAssetsLessVested);
}

/**
 * Converts shares amount (sUSDv) to equivalent asset amount (USDv)
 * This is the reverse of convertToShares()
 * @param sharesAmount - Amount of staking tokens (shares)
 * @param totalAssets - Total assets in the vault
 * @param unvestedAmount - Amount of assets still vesting
 * @param totalSupply - Total supply of staking tokens
 * @returns Equivalent amount in deposit tokens
 */
export function convertToAssets(sharesAmount: BN, totalAssets: BN, unvestedAmount: BN, totalSupply: BN): BN {
    // If no shares exist yet, 1:1 conversion
    if (totalSupply.eq(new BN(0))) {
        return sharesAmount;
    }

    // Calculate effective assets (excluding unvested rewards)
    const totalAssetsLessVested = totalAssets.sub(unvestedAmount);

    // assets = (sharesAmount * effectiveAssets) / totalSupply
    return sharesAmount.mul(totalAssetsLessVested).div(totalSupply);
}

/**
 * Complete example demonstrating how to interact with the Stake program
 * This function shows how to:
 * 1. Initialize connection and program instance
 * 2. Fetch stake vault state and staking token information
 * 3. Calculate vesting amounts and exchange rates
 * 4. Convert between assets and shares using current rates
 */
export async function stakeExample(): Promise<void> {
    console.log("\n🥩 === STAKE PROGRAM EXAMPLE ===");
    console.log("Demonstrating how to interact with the Solomon Stake program\n");

    try {
        // Initialize connection to Solana blockchain
        console.log(`🔗 Connecting to Solana RPC: ${config.solanaRpcUrl}`);
        const connection = new Connection(config.solanaRpcUrl);

        // Use a default salt for this example (8 zero bytes)
        // In practice, you'd use different salts for different stake vaults
        const salt = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0]);
        console.log(`🧂 Using vault salt: [${Array.from(salt).join(", ")}]`);

        // Create Anchor program instance for the Stake program
        const stakeProgram = new Program<Stake>(IDL as Stake, {
            connection
        });
        console.log(`📦 Stake program ID: ${stakeProgram.programId.toBase58()}\n`);

        // Fetch stake vault state from blockchain
        const stakeVaultState = await getStakeVaultState(stakeProgram, salt);

        // Get staking token (shares) information
        console.log("🪙 Fetching staking token information...");
        const stakingToken = getStakingToken(stakeProgram, salt);
        console.log(`   Staking token mint: ${stakingToken.toBase58()}`);

        const stakingTokenMint = await getMint(connection, stakingToken);
        console.log(`   Current supply: ${stakingTokenMint.supply.toString()}`);
        console.log(`   Decimals: ${stakingTokenMint.decimals}\n`);

        // Display detailed stake vault state
        console.log("📊 STAKE VAULT STATE DETAILS:");
        console.log(`   Admin: ${stakeVaultState.admin.toBase58()}`);
        console.log(`   Deposit Token: ${stakeVaultState.depositToken.toBase58()}`);
        console.log(`   Total Assets: ${stakeVaultState.totalAssets.toString()}`);
        console.log(`   Vesting Amount: ${stakeVaultState.vestingAmount.toString()}`);
        console.log(`   Min Shares: ${stakeVaultState.minShares.toString()}`);
        console.log(
            `   Last Distribution: ${stakeVaultState.lastDistributionTime} (${new Date(stakeVaultState.lastDistributionTime * 1000).toISOString()})`
        );
        console.log(`   Cooldown Period: ${stakeVaultState.cooldown} seconds`);
        console.log(`   Vesting Period: ${stakeVaultState.vestingPeriod} seconds`);
        console.log(`   PDA Bump: ${stakeVaultState.bump}`);
        console.log(`   Rewarders (${stakeVaultState.rewarders.length}):`);
        stakeVaultState.rewarders.forEach((rewarder, i) => {
            console.log(`     ${i + 1}. ${rewarder.toBase58()}`);
        });

        // Calculate current vesting status
        console.log("\n⏰ VESTING CALCULATIONS:");
        const unvestedAmount = getUnvestedAmount(
            stakeVaultState.vestingAmount,
            stakeVaultState.lastDistributionTime,
            stakeVaultState.vestingPeriod
        );
        console.log(`   Unvested Amount: ${unvestedAmount.toString()}`);
        console.log(`   Vested Amount: ${stakeVaultState.vestingAmount.sub(unvestedAmount).toString()}`);

        const vestingProgress = stakeVaultState.vestingAmount.eq(new BN(0))
            ? 100
            : stakeVaultState.vestingAmount
                  .sub(unvestedAmount)
                  .mul(new BN(100))
                  .div(stakeVaultState.vestingAmount)
                  .toNumber();
        console.log(`   Vesting Progress: ${vestingProgress}%`);

        // Demonstrate share/asset conversions with example amounts
        console.log("\n🔄 CONVERSION EXAMPLES:");
        const totalSupply = new BN(stakingTokenMint.supply);

        // Example 1: Converting 1000 shares (sUSDv) to assets (USDv)
        const exampleSharesAmount = new BN("1000000000000"); // 1000 sUSDv (9 decimals)
        const sharesAmountInAssets = convertToAssets(
            exampleSharesAmount,
            stakeVaultState.totalAssets,
            unvestedAmount,
            totalSupply
        );

        console.log(
            `   1000 shares (sUSDv) = ${(sharesAmountInAssets.toNumber() / 1e9).toFixed(4)} deposit tokens (USDv)`
        );

        // Example 2: Converting 1000 assets (USDv) to shares
        const exampleAssetsAmount = new BN("1000000000000"); // 1000 USDv (9 decimals)
        const assetsAmountInShares = convertToShares(
            exampleAssetsAmount,
            stakeVaultState.totalAssets,
            unvestedAmount,
            totalSupply
        );

        console.log(
            `   1000 deposit tokens (USDv) = ${(assetsAmountInShares.toNumber() / 1e9).toFixed(4)} shares (sUSDv)`
        );

        // Calculate current exchange rate
        const exchangeRate = totalSupply.eq(new BN(0))
            ? 1
            : stakeVaultState.totalAssets.sub(unvestedAmount).toNumber() / totalSupply.toNumber();
        console.log(`   Current exchange rate: 1 share = ${exchangeRate.toFixed(6)} assets`);

        console.log("\n✅ Stake example completed successfully!");
    } catch (error) {
        console.error("\n❌ Error in stake example:", error);
        throw error;
    }
}
