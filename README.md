# Solomon Program Examples

A comprehensive reference implementation for interacting with Solomon Labs' Solana programs, featuring both high-level and zero-dependency approaches for maximum flexibility and integration options.

## Overview

This repository provides production-ready examples for reading and parsing data from Solomon Labs' two core Solana programs:

- **🏦 Vault Program** - Multi-asset vault management with dynamic exchange rates to USDv
- **🥩 Stake Program** - Staking vault with vesting rewards (yield) and share conversions (USdv <-> sUSDv)

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Yarn 4.2.2+

### Installation

```bash
git clone https://github.com/SolomonLabs/solomon-program-examples.git
cd solomon-program-examples
yarn install
```

### Environment Setup

Create a `.env` file in the root directory:

```env
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
```

Don't use the solana.com RPC as `getProgramAccounts` is disabled for public use and some of the examples will fail.

### Run Examples

```bash
# Standard examples (uses Solana Web3.js + Anchor)
yarn examples

# Zero-dependency examples (uses native fetch + minimal crypto)
yarn examples-native
```

## 🏦 Vault Program Integration

The Vault Program manages multi-asset vaults with dynamic exchange rates for deposits and redemptions to USDv.

### Key Data Structures

#### Vault State

```typescript
interface VaultState {
    vaultTokenMint: PublicKey; // USDv token mint address
    assetManagers: PublicKey[]; // Authorized asset managers
    roleManagers: PublicKey[]; // Authorized role managers
    withdrawAddresses: PublicKey[]; // Authorized withdrawal addresses
    admin: PublicKey; // Vault administrator
    bump: number; // PDA bump seed
}
```

#### Exchange Rates

```typescript
interface ExchangeRate {
    asset: PublicKey; // Asset mint address (USDC, USDT, etc.)
    depositRate: BN; // Asset per USDv (9 decimals)
    redeemRate: BN; // Asset per USDv (9 decimals)
}
```

### Usage Examples

#### Standard Approach

```typescript
import { getVaultState, getExchangeRates, getDepositExchangeAmount } from "./examples/anchor-solana-web3/vault";

const vaultProgram = new Program<Vault>(IDL, { connection });
const vaultState = await getVaultState(vaultProgram);
const exchangeRates = await getExchangeRates(vaultProgram);

// Calculate USDv received for 100 USDC deposit
const usdcAmount = new BN("100000000"); // 100 USDC (6 decimals)
const usdvReceived = getDepositExchangeAmount(
    usdcAmount,
    6, // USDC decimals
    exchangeRates[0].account.depositRate
);
```

#### Zero-Dependency Approach

```typescript
import { getVaultState, getExchangeRates, getDepositExchangeAmount } from "./examples/zero-dependency/vault";

const rpc = new SolanaRPC("https://api.mainnet-beta.solana.com");
const vaultState = await getVaultState(rpc, vaultProgramId);
const exchangeRates = await getExchangeRates(rpc, vaultProgramId);

// Calculate USDv received for 100 USDC deposit
const usdcAmount = 100000000n; // 100 USDC (6 decimals)
const usdvReceived = getDepositExchangeAmount(
    usdcAmount,
    6, // USDC decimals
    exchangeRates[0].depositRate
);
```

### Program Addresses

- **Program ID**: `D4AiKFxjZBrhd6MeRAAj6wNxFcZJuRMBrXW9UpqeS8Ax`
- **Vault State PDA**: Derived from `["vault-state"]`
- **Exchange Rate PDA**: Derived from `["exchange-rate", asset_mint]`

## 🥩 Stake Program Integration

The Stake Program manages staking vaults with vesting rewards and dynamic share-to-asset conversions.

### Key Data Structures

#### Stake Vault State

```typescript
interface StakeVaultState {
    admin: PublicKey; // Vault administrator
    depositToken: PublicKey; // Stakeable token (USDv)
    vestingAmount: BN; // Currently vesting rewards (yield)
    totalAssets: BN; // Total managed assets
    minShares: BN; // Minimum shares for operations
    lastDistributionTime: number; // Last reward distribution timestamp
    cooldown: number; // Withdrawal cooldown period (seconds)
    vestingPeriod: number; // Reward vesting period (seconds)
    bump: number; // PDA bump seed
    rewarders: PublicKey[]; // Authorized reward distributors
}
```

### Key Functions

#### Vesting Calculations

```typescript
// Calculate unvested (locked) rewards
const unvestedAmount = getUnvestedAmount(vestingAmount, lastDistributionTime, vestingPeriod);

// Effective assets exclude unvested rewards
const effectiveAssets = totalAssets - unvestedAmount;
```

#### Share Conversions

```typescript
// Convert USDv to sUSDv shares
const shares = convertToShares(assetAmount, totalAssets, unvestedAmount, totalSupply);

// Convert sUSDv shares to USDv
const assets = convertToAssets(sharesAmount, totalAssets, unvestedAmount, totalSupply);
```

### Program Addresses

- **Stake Program ID**: `HSnn7bDvkZSEwujZDPtUcdo9KL7Conycgmy8m6mBFD5`
- **Vault State PDA**: Derived from `["vault-state", salt]`
- **Staking Token PDA**: Derived from `["staking-token", vault_state_pda]`

### Usage Examples

#### Fetching Staking Data

```typescript
// Standard approach
const stakeProgram = new Program<Stake>(IDL, { connection });
const salt = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0]);
const vaultState = await getStakeVaultState(stakeProgram, salt);

// Zero-dependency approach
const rpc = new SolanaRPC(rpcUrl);
const vaultState = await getStakeVaultState(rpc, stakeProgramId, salt);
```

#### Calculating Exchange Rates

```typescript
const unvestedAmount = getUnvestedAmount(vaultState.vestingAmount, vaultState.lastDistributionTime, vaultState.vestingPeriod);

// 1000 USDv → sUSDv shares
const shares = convertToShares(
    1000000000000n, // 1000 USDv (9 decimals)
    vaultState.totalAssets,
    unvestedAmount,
    stakingTokenSupply
);

// Current exchange rate (sUSDv per USDv)
const exchangeRate = vaultState.totalAssets === 0n ? 1.0 : Number(vaultState.totalAssets - unvestedAmount) / Number(stakingTokenSupply);
```

## 🔍 Account Discovery

### Finding Program Accounts

Both implementations support account discovery patterns:

```typescript
// Get all exchange rates
const exchangeRates = await vaultProgram.account.exchangeRate.all();

// Get all stake vault states
const stakeAccounts = await stakeProgram.account.vaultState.all();
```

### PDA Derivation

Understanding Program Derived Addresses (PDAs) for direct account access:

```typescript
// Vault state PDA
const [vaultStatePDA] = PublicKey.findProgramAddressSync([Buffer.from("vault-state")], vaultProgramId);

// Exchange rate PDA for specific asset
const [exchangeRatePDA] = PublicKey.findProgramAddressSync([Buffer.from("exchange-rate"), assetMint.toBuffer()], vaultProgramId);

// Stake vault state PDA
const [stakeVaultPDA] = PublicKey.findProgramAddressSync([Buffer.from("vault-state"), Buffer.from(salt)], stakeProgramId);
```

## 📖 API Reference

### Vault Program Functions

| Function                     | Description                     | Returns          |
| ---------------------------- | ------------------------------- | ---------------- |
| `getVaultState()`            | Fetch vault configuration       | `VaultState`     |
| `getExchangeRates()`         | Get all asset exchange rates    | `ExchangeRate[]` |
| `getDepositExchangeAmount()` | Calculate USDv from deposit     | `BN \| bigint`   |
| `getRedeemExchangeAmount()`  | Calculate asset from redemption | `BN \| bigint`   |

### Stake Program Functions

| Function               | Description                      | Returns           |
| ---------------------- | -------------------------------- | ----------------- |
| `getStakeVaultState()` | Fetch stake vault config         | `StakeVaultState` |
| `getUnvestedAmount()`  | Calculate unvested rewards/yield | `BN \| bigint`    |
| `convertToShares()`    | Convert assets to shares         | `BN \| bigint`    |
| `convertToAssets()`    | Convert shares to assets         | `BN \| bigint`    |

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

## 🆘 Support

- **Documentation**: [Solomon Labs Docs](https://docs.solomonlabs.org)
- **Issues**: [GitHub Issues](https://github.com/SolomonLabs/solomon-program-examples/issues)
- **Email**: joshua@solomonlabs.org

## 🔗 Links

- [Solomon Labs Website](https://solomonlabs.org)
- [Vault Program on Solscan](https://solscan.io/account/D4AiKFxjZBrhd6MeRAAj6wNxFcZJuRMBrXW9UpqeS8Ax)
- [Stake Program on Solscan](https://solscan.io/account/HSnn7bDvkZSEwujZDPtUcdo9KL7Conycgmy8m6mBFD5)
- [USDv on Solscan](https://solscan.io/token/Ex5DaKYMCN6QWFA4n67TmMwsH8MJV68RX6YXTmVM532C)
- [sUSDv on Solscan](https://solscan.io/token/pTA4St7D5WshfLUPBXoaxn5m8e3k2ort2DVt3gUTa17)
- [Solomon TVL Attestations](https://github.com/SolomonLabs/attestations)

---
