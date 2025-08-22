import { config as dotenvConfig } from "dotenv";

dotenvConfig();

export const config = {
    // Solana configuration
    solanaRpcUrl: process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com"
};
