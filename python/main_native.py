from zero_dependency.config import SOLANA_RPC_URL, VAULT_PROGRAM_ID, STAKE_PROGRAM_ID, USDC_MINT, USDT_MINT
from zero_dependency.rpc import SolanaRPC
from zero_dependency.vault import get_vault_state, get_exchange_rate_for_asset
from zero_dependency.stake import get_stake_vault_state, get_staking_mint_info
from zero_dependency.maths import get_unvested_amount, convert_to_assets, convert_to_shares

def human(amount: int, decimals: int) -> str:
    neg = amount < 0
    n = -amount if neg else amount
    q, r = divmod(n, 10**decimals)
    s = f"{q}.{str(r).zfill(decimals)}"
    return f"-{s}" if neg else s

def run() -> int:
    rpc = SolanaRPC(SOLANA_RPC_URL)

    print("🚀 Solomon Program Python Examples (Zero-Dependency)")
    print("=" * 50)
    print("Examples using native fetch/crypto + manual decoding (no web3/anchor)")

    # ===================== VAULT =====================
    print("\n🦉 === VAULT PROGRAM (NATIVE) ===")
    print(f"🔗 RPC: {SOLANA_RPC_URL}")
    print(f"📦 Program ID: {VAULT_PROGRAM_ID}")

    st = get_vault_state(rpc, VAULT_PROGRAM_ID)
    print("\n📊 VAULT STATE DETAILS:")
    print(f"   Vault Token Mint: {st['vaultTokenMint']}")
    print(f"   Admin: {st['admin']}")
    print(f"   Asset Managers ({len(st['assetManagers'])}):")
    for i in range(len(st['assetManagers'])):
        print(f"     {i+1}. {st['assetManagers'][i]}")
    print(f"   Role Managers ({len(st['roleManagers'])}):")
    for i in range(len(st['roleManagers'])):
        print(f"     {i+1}. {st['roleManagers'][i]}")
    print(f"   Withdraw Addresses ({len(st['withdrawAddresses'])}):")
    for i in range(len(st['withdrawAddresses'])):
        print(f"     {i+1}. {st['withdrawAddresses'][i]}")
    print(f"   PDA Bump: {st['bump']}")

    usdc = get_exchange_rate_for_asset(rpc, VAULT_PROGRAM_ID, USDC_MINT)
    usdt = get_exchange_rate_for_asset(rpc, VAULT_PROGRAM_ID, USDT_MINT)

    print("\n💰 EXCHANGE RATES:")
    if usdc:
        print("   USDC:")
        print(f"     Mint: {usdc['asset']}")
        print(f"     Deposit Rate: {usdc['depositRate']}")
        print(f"     Redeem Rate:  {usdc['redeemRate']}")
    else:
        print("   (USDC not configured)")
    if usdt:
        print("   USDT:")
        print(f"     Mint: {usdt['asset']}")
        print(f"     Deposit Rate: {usdt['depositRate']}")
        print(f"     Redeem Rate:  {usdt['redeemRate']}")
    else:
        print("   (USDT not configured)")

    if usdc and usdt:
        print("\n🔄 EXCHANGE CALCULATION EXAMPLES:")
        usdv_from_100_usdc = (100_000_000 * usdc['depositRate']) // 1_000_000_000  # normalized to 9 decimals
        usdv_from_50_usdt  = (50_000_000  * usdt['depositRate']) // 1_000_000_000
        usdc_from_100_usdv = (100_000_000_000 * usdc['redeemRate']) // 1_000_000_000
        usdt_from_100_usdv = (100_000_000_000 * usdt['redeemRate']) // 1_000_000_000
        print(f"   100 USDC  → {human(usdv_from_100_usdc, 9)} USDv")
        print(f"   50  USDT  → {human(usdv_from_50_usdt, 9)} USDv")
        print(f"   100 USDv → {human(usdc_from_100_usdv, 6)} USDC")
        print(f"   100 USDv → {human(usdt_from_100_usdv, 6)} USDT")
    else:
        print("\n🔄 EXCHANGE CALCULATION EXAMPLES: (skipped - rates not found)")

    # ===================== STAKE =====================
    print("\n🥩 === STAKE PROGRAM (NATIVE) ===")
    print(f"📦 Program ID: {STAKE_PROGRAM_ID}")
    salt = bytes([0] * 8)
    sv = get_stake_vault_state(rpc, STAKE_PROGRAM_ID, salt)
    mint = get_staking_mint_info(rpc, STAKE_PROGRAM_ID, salt)

    print("\n📊 STAKE VAULT STATE DETAILS:")
    print(f"   Admin: {sv['admin']}")
    print(f"   Deposit Token: {sv['depositToken']}")
    print(f"   Total Assets: {sv['totalAssets']}")
    print(f"   Vesting Amount: {sv['vestingAmount']}")
    print(f"   Min Shares: {sv['minShares']}")
    print(f"   Last Distribution: {sv['lastDistributionTime']} (unix)")
    print(f"   Cooldown: {sv['cooldown']} sec")
    print(f"   Vesting Period: {sv['vestingPeriod']} sec")
    print(f"   PDA Bump: {sv['bump']}")
    print(f"   Rewarders ({len(sv['rewarders'])}):")
    for i in range(len(sv['rewarders'])):
        print(f"     {i+1}. {sv['rewarders'][i]}")
    print(f"   Staking Mint: {mint['mint']}")
    print(f"   Mint Supply: {mint['supply']}")
    print(f"   Mint Decimals: {mint['decimals']}")

    unvested = get_unvested_amount(sv["vestingAmount"], sv["lastDistributionTime"], sv["vestingPeriod"])
    total_supply = mint["supply"]
    s2a = convert_to_assets(1_000_000_000_000, sv["totalAssets"], unvested, total_supply)
    a2s = convert_to_shares(1_000_000_000_000, sv["totalAssets"], unvested, total_supply)
    rate = (sv["totalAssets"] - unvested) / total_supply if total_supply else 1.0

    print("\n⏰ VESTING CALCULATIONS:")
    print(f"   Unvested Amount: {unvested}")
    print(f"   Vested Amount:   {sv['vestingAmount'] - unvested}")

    print("\n🔄 CONVERSION EXAMPLES:")
    print(f"   1000 shares (sUSDv) → {human(s2a, 9)} USDv")
    print(f"   1000 USDv → {human(a2s, 9)} shares (sUSDv)")
    print(f"   Current exchange rate: 1 share = {rate:.6f} assets")

    print("\n✅ Python zero-dependency examples completed.")
    return 0

if __name__ == "__main__":
    raise SystemExit(run())
