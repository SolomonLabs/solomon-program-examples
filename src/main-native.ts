#!/usr/bin/env node

/**
 * Main entry point for Solomon Program zero dependency Examples
 *
 * This file demonstrates how to interact with Solomon Labs' Solana programs using only:
 * - zero dependency fetch for RPC calls
 * - zero dependency crypto APIs for hashing and derivation
 * - Manual data decoding without Anchor dependencies
 *
 * Programs demonstrated:
 * 1. Vault Program - Multi-asset vault management with exchange rates
 * 2. Stake Program - Staking vault with vesting rewards and share conversions
 *
 * Run with: npm run dev:zero dependency or yarn dev:zero dependency
 */

import { config } from "./config";
import type { Config } from "./examples/zero-dependency/interfaces";
import { stakeExample } from "./examples/zero-dependency/stake";
import { vaultExample } from "./examples/zero-dependency/vault";

const nativeConfig: Config = {
    solanaRpcUrl: config.solanaRpcUrl,
    vaultProgramId: "D4AiKFxjZBrhd6MeRAAj6wNxFcZJuRMBrXW9UpqeS8Ax",
    stakeProgramId: "HSnn7bDvkZSEwujZDPtUcdo9KL7Conycgmy8m6mBFD5"
};

/**
 * Main execution function
 * Runs both program examples sequentially with error handling
 */
async function main(): Promise<void> {
    console.log("🚀 Solomon Program zero dependency Examples");
    console.log("=".repeat(50));
    console.log("Examples for interacting with Solomon Solana programs using zero dependency APIs");

    const startTime = Date.now();
    let vaultSuccess = false;
    let stakeSuccess = false;

    try {
        // Run Vault Program example
        console.log("🦉 Starting zero dependency Vault Program example...");
        await vaultExample(nativeConfig);
        vaultSuccess = true;
        console.log(`\n${"=".repeat(50)}`);
    } catch (error) {
        console.error("\n❌ zero dependency Vault Program example failed:");
        console.error(error);
        console.log(`\n${"=".repeat(50)}`);
    }

    try {
        // Run Stake Program example
        console.log("\n🥩 Starting zero dependency Stake Program example...");
        await stakeExample(nativeConfig);
        stakeSuccess = true;
        console.log(`\n${"=".repeat(50)}`);
    } catch (error) {
        console.error("\n❌ zero dependency Stake Program example failed:");
        console.error(error);
        console.log(`\n${"=".repeat(50)}`);
    }

    // Summary
    const duration = Date.now() - startTime;
    console.log("\n📋 EXECUTION SUMMARY:");
    console.log(`   zero dependency Vault Program: ${vaultSuccess ? "✅ Success" : "❌ Failed"}`);
    console.log(`   zero dependency Stake Program: ${stakeSuccess ? "✅ Success" : "❌ Failed"}`);
    console.log(`   Total Duration: ${duration}ms`);

    const successCount = (vaultSuccess ? 1 : 0) + (stakeSuccess ? 1 : 0);
    console.log(`\n🎯 ${successCount}/2 zero dependency examples completed successfully!`);

    if (successCount === 2) {
        console.log("\n🎉 All zero dependency examples completed successfully!");
    } else {
        console.log("\n⚠️ Some zero dependency examples failed. Check the error messages above.");
        console.log("Common issues:");
        console.log("  • Network connectivity problems");
        console.log("  • Invalid program IDs in configuration");
        console.log("  • Program accounts not found (programs may not be deployed)");
        console.log("  • RPC endpoint rate limiting");
        console.log("  • Incorrect account data structure (program version mismatch)");

        // Exit with error code if any examples failed
        process.exit(1);
    }
}

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
    console.error("❌ Unhandled Rejection at:", promise, "reason:", reason);
    process.exit(1);
});

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
    console.error("❌ Uncaught Exception:", error);
    process.exit(1);
});

// Run the main function
if (require.main === module) {
    main().catch((error) => {
        console.error("❌ Fatal error in main():", error);
        process.exit(1);
    });
}
