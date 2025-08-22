/**
 * Native Stake Program Example - No Anchor/Solana dependencies
 * Demonstrates how to interact with the Solomon Stake program using only native fetch and crypto
 */

import { base58Decode, base58Encode, findProgramAddress } from "./crypto";
import {
    decodeAddress,
    decodeFixedBytes,
    decodeU32,
    decodeU64,
    decodeVectorAddress,
    skipDiscriminator
} from "./decoder";
import { SolanaRPC } from "./fetch";
import type { Config, StakeVaultStateData } from "./interfaces";

/**
 * Decodes stake vault state data from raw bytes
 */
export function decodeStakeVaultState(data: string): StakeVaultStateData {
    const bytes = Buffer.from(data, "base64");
    const dataWithoutDiscriminator = skipDiscriminator(bytes);

    let offset = 0;

    // Decode admin (32 bytes)
    const [adminBytes, newOffset1] = decodeAddress(dataWithoutDiscriminator, offset);
    const admin = base58Encode(adminBytes);
    offset = newOffset1;

    // Decode deposit token (32 bytes)
    const [depositTokenBytes, newOffset2] = decodeAddress(dataWithoutDiscriminator, offset);
    const depositToken = base58Encode(depositTokenBytes);
    offset = newOffset2;

    // Decode vesting amount (8 bytes)
    const [vestingAmount, newOffset3] = decodeU64(dataWithoutDiscriminator, offset);
    offset = newOffset3;

    // Decode total assets (8 bytes)
    const [totalAssets, newOffset4] = decodeU64(dataWithoutDiscriminator, offset);
    offset = newOffset4;

    // Decode min shares (8 bytes)
    const [minShares, newOffset5] = decodeU64(dataWithoutDiscriminator, offset);
    offset = newOffset5;

    // Decode last distribution time (4 bytes)
    const [lastDistributionTime, newOffset6] = decodeU32(dataWithoutDiscriminator, offset);
    offset = newOffset6;

    // Decode cooldown (4 bytes)
    const [cooldown, newOffset7] = decodeU32(dataWithoutDiscriminator, offset);
    offset = newOffset7;

    // Decode vesting period (4 bytes)
    const [vestingPeriod, newOffset8] = decodeU32(dataWithoutDiscriminator, offset);
    offset = newOffset8;

    // Decode bump (1 byte)
    const [bumpBytes, newOffset9] = decodeFixedBytes(dataWithoutDiscriminator, offset, 1);
    const bump = bumpBytes[0];
    offset = newOffset9;

    // Decode rewarders vector
    const [rewarderBytes, _newOffset10] = decodeVectorAddress(dataWithoutDiscriminator, offset);
    const rewarders = rewarderBytes.map((bytes) => base58Encode(bytes));

    return {
        admin,
        depositToken,
        vestingAmount,
        totalAssets,
        minShares,
        lastDistributionTime,
        cooldown,
        vestingPeriod,
        bump,
        rewarders
    };
}

/**
 * Generates the PDA for the stake vault state
 */
export async function getStakeVaultPDA(stakeProgramId: string, salt: Uint8Array): Promise<string> {
    const programIdBytes = base58Decode(stakeProgramId);
    const seeds = [Buffer.from("vault-state"), Buffer.from(salt)];

    const [pda] = await findProgramAddress(seeds, programIdBytes);
    return base58Encode(pda);
}

/**
 * Generates the PDA for the staking token mint
 */
export async function getStakingTokenPDA(stakeProgramId: string, salt: Uint8Array): Promise<string> {
    const stakeVaultPDA = await getStakeVaultPDA(stakeProgramId, salt);
    const stakeVaultBytes = base58Decode(stakeVaultPDA);
    const programIdBytes = base58Decode(stakeProgramId);

    const seeds = [Buffer.from("staking-token"), Buffer.from(stakeVaultBytes)];

    const [pda] = await findProgramAddress(seeds, programIdBytes);
    return base58Encode(pda);
}

/**
 * Fetches stake vault state from the blockchain
 */
export async function getStakeVaultState(
    rpc: SolanaRPC,
    stakeProgramId: string,
    salt: Uint8Array
): Promise<StakeVaultStateData> {
    console.log("🔋 Fetching stake vault state from blockchain...");

    const stakeVaultPDA = await getStakeVaultPDA(stakeProgramId, salt);
    console.log(`   Stake vault PDA: ${stakeVaultPDA}`);

    const accountInfo = await rpc.getAccountInfo(stakeVaultPDA);
    if (!accountInfo?.data) {
        throw new Error(`Stake vault state not found at PDA: ${stakeVaultPDA}`);
    }

    const vaultState = decodeStakeVaultState(accountInfo.data[0]);
    console.log("✅ Successfully fetched stake vault state");

    return vaultState;
}

/**
 * Calculates the amount of tokens still vesting
 */
export function getUnvestedAmount(vestingAmount: bigint, lastDistributionTime: number, vestingPeriod: number): bigint {
    if (vestingAmount === 0n) {
        return 0n;
    }

    const now = Math.floor(Date.now() / 1000);
    const timePassed = now - lastDistributionTime;

    if (timePassed >= vestingPeriod) {
        return 0n;
    }

    const remainingTime = vestingPeriod - timePassed;
    return (BigInt(remainingTime) * vestingAmount) / BigInt(vestingPeriod);
}

/**
 * Converts asset amount to shares
 */
export function convertToShares(
    assetAmount: bigint,
    totalAssets: bigint,
    unvestedAmount: bigint,
    totalSupply: bigint
): bigint {
    if (totalAssets === 0n) {
        return assetAmount;
    }

    const totalAssetsLessVested = totalAssets - unvestedAmount;
    return (assetAmount * totalSupply) / totalAssetsLessVested;
}

/**
 * Converts shares amount to assets
 */
export function convertToAssets(
    sharesAmount: bigint,
    totalAssets: bigint,
    unvestedAmount: bigint,
    totalSupply: bigint
): bigint {
    if (totalSupply === 0n) {
        return sharesAmount;
    }

    const totalAssetsLessVested = totalAssets - unvestedAmount;
    return (sharesAmount * totalAssetsLessVested) / totalSupply;
}

/**
 * Complete native stake example
 */
export async function stakeExample(config: Config): Promise<void> {
    console.log("\n🥩 === STAKE PROGRAM NATIVE EXAMPLE ===");
    console.log("Demonstrating how to interact with Solomon Stake using native fetch\n");

    try {
        // Initialize RPC client
        console.log(`🔗 Connecting to Solana RPC: ${config.solanaRpcUrl}`);
        const rpc = new SolanaRPC(config.solanaRpcUrl);

        // Use default salt (8 zero bytes)
        const salt = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0]);
        console.log(`🧂 Using vault salt: [${Array.from(salt).join(", ")}]`);

        console.log(`📦 Stake program ID: ${config.stakeProgramId}\n`);

        // Fetch stake vault state
        const stakeVaultState = await getStakeVaultState(rpc, config.stakeProgramId, salt);

        // Get staking token information
        console.log("🪙 Fetching staking token information...");
        const stakingTokenAddress = await getStakingTokenPDA(config.stakeProgramId, salt);
        console.log(`   Staking token mint: ${stakingTokenAddress}`);

        const stakingTokenMint = await rpc.getMintInfo(stakingTokenAddress);
        console.log(`   Current supply: ${stakingTokenMint.supply}`);
        console.log(`   Decimals: ${stakingTokenMint.decimals}\n`);

        // Display detailed stake vault state
        console.log("📊 STAKE VAULT STATE DETAILS:");
        console.log(`   Admin: ${stakeVaultState.admin}`);
        console.log(`   Deposit Token: ${stakeVaultState.depositToken}`);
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
            console.log(`     ${i + 1}. ${rewarder}`);
        });

        // Calculate current vesting status
        console.log("\n⏰ VESTING CALCULATIONS:");
        const unvestedAmount = getUnvestedAmount(
            stakeVaultState.vestingAmount,
            stakeVaultState.lastDistributionTime,
            stakeVaultState.vestingPeriod
        );
        console.log(`   Unvested Amount: ${unvestedAmount.toString()}`);
        console.log(`   Vested Amount: ${(stakeVaultState.vestingAmount - unvestedAmount).toString()}`);

        const vestingProgress =
            stakeVaultState.vestingAmount === 0n
                ? 100
                : Number(((stakeVaultState.vestingAmount - unvestedAmount) * 100n) / stakeVaultState.vestingAmount);
        console.log(`   Vesting Progress: ${vestingProgress.toFixed(2)}%`);

        // Demonstrate share/asset conversions
        console.log("\n🔄 CONVERSION EXAMPLES:");
        const totalSupply = BigInt(stakingTokenMint.supply);

        // Example 1: Converting shares to assets
        const exampleSharesAmount = 1000000000000n; // 1000 sUSDv (9 decimals)
        const sharesAmountInAssets = convertToAssets(
            exampleSharesAmount,
            stakeVaultState.totalAssets,
            unvestedAmount,
            totalSupply
        );

        console.log(`   1000 shares (sUSDv) = ${Number(sharesAmountInAssets) / 1e9} deposit tokens (USDv)`);

        // Example 2: Converting assets to shares
        const exampleAssetsAmount = 1000000000000n; // 1000 USDv (9 decimals)
        const assetsAmountInShares = convertToShares(
            exampleAssetsAmount,
            stakeVaultState.totalAssets,
            unvestedAmount,
            totalSupply
        );

        console.log(`   1000 deposit tokens (USDv) = ${Number(assetsAmountInShares) / 1e9} shares (sUSDv)`);

        // Calculate current exchange rate
        const exchangeRate =
            totalSupply === 0n ? 1 : Number(stakeVaultState.totalAssets - unvestedAmount) / Number(totalSupply);
        console.log(`   Current exchange rate: 1 share = ${exchangeRate.toFixed(6)} assets`);

        console.log("\n✅ Native stake example completed successfully!");
    } catch (error) {
        console.error("\n❌ Error in native stake example:", error);
        throw error;
    }
}
