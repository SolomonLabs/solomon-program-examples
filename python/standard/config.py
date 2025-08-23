import os

SOLANA_RPC_URL = os.getenv("SOLANA_RPC_URL", "https://api.mainnet-beta.solana.com")

# Program IDs from repo
VAULT_PROGRAM_ID = "D4AiKFxjZBrhd6MeRAAj6wNxFcZJuRMBrXW9UpqeS8Ax"
STAKE_PROGRAM_ID = "HSnn7bDvkZSEwujZDPtUcdo9KL7Conycgmy8m6mBFD5"

# Known assets
USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"  # 6 decimals
USDT_MINT = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB"  # 6 decimals
