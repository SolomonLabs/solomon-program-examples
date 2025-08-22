#!/usr/bin/env node

/**
 * Main entry point for Solomon Program Examples
 *
 * This file demonstrates how to interact with Solomon Labs' Solana programs:
 * 1. Vault Program - Multi-asset vault management with exchange rates
 * 2. Stake Program - Staking vault with vesting rewards and share conversions
 *
 * Run with: npm run dev or yarn dev
 */

import { stakeExample } from "./examples/anchor-solana-web3/stake";
import { vaultExample } from "./examples/anchor-solana-web3/vault";

/**
 * Main execution function
 * Runs both program examples sequentially with error handling
 */
async function main(): Promise<void> {
    console.log("🚀 Solomon Program Examples");
    console.log("=".repeat(50));
    console.log("Examples for interacting with Solomon Solana programs");

    const startTime = Date.now();
    let vaultSuccess = false;
    let stakeSuccess = false;

    try {
        // Run Vault Program example
        console.log("🏦 Starting Vault Program example...");
        await vaultExample();
        vaultSuccess = true;
        console.log(`\n${"=".repeat(50)}`);
    } catch (error) {
        console.error("\n❌ Vault Program example failed:");
        console.error(error);
        console.log(`\n${"=".repeat(50)}`);
    }

    try {
        // Run Stake Program example
        console.log("\n🥩 Starting Stake Program example...");
        await stakeExample();
        stakeSuccess = true;
        console.log(`\n${"=".repeat(50)}`);
    } catch (error) {
        console.error("\n❌ Stake Program example failed:");
        console.error(error);
        console.log(`\n${"=".repeat(50)}`);
    }

    // Summary
    const duration = Date.now() - startTime;
    console.log("\n📋 EXECUTION SUMMARY:");
    console.log(`   Vault Program: ${vaultSuccess ? "✅ Success" : "❌ Failed"}`);
    console.log(`   Stake Program: ${stakeSuccess ? "✅ Success" : "❌ Failed"}`);
    console.log(`   Total Duration: ${duration}ms`);

    const successCount = (vaultSuccess ? 1 : 0) + (stakeSuccess ? 1 : 0);
    console.log(`\n🎯 ${successCount}/2 examples completed successfully!`);

    if (successCount === 2) {
        console.log("\n🎉 All examples completed successfully!");
    } else {
        console.log("\n⚠️  Some examples failed. Check the error messages above.");
        console.log("Common issues:");
        console.log("  • Network connectivity problems");
        console.log("  • Program accounts not found (programs may not be deployed)");
        console.log("  • RPC endpoint rate limiting");
        console.log("  • Missing environment configuration");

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
