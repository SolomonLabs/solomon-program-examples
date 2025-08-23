# Utilities for formatting, vesting math, and share/asset conversions.

from typing import Union
from solders.pubkey import Pubkey

# b58(value: bytes | solders.Pubkey) -> str
# Helper that normalizes a 32-byte pubkey or a solders.Pubkey into a base58 string.
def b58(value: Union[bytes, Pubkey]) -> str:
    if isinstance(value, Pubkey):
        return str(value)
    return str(Pubkey.from_bytes(value))

# get_unvested_amount(vesting_amount: int, last_dist_unix: int, vesting_period_s: int, now_unix?: int) -> int
# Computes how much reward remains locked (unvested) linearly over [last_dist_unix, last_dist_unix + vesting_period_s].
# Returns integer amount in the same units/decimals as `vesting_amount`.
def get_unvested_amount(vesting_amount: int, last_dist_unix: int, vesting_period_s: int, now_unix: int | None = None) -> int:
    if vesting_amount == 0:
        return 0
    import time
    now = int(now_unix if now_unix is not None else time.time())
    t = now - last_dist_unix
    if t >= vesting_period_s:
        return 0
    rem = vesting_period_s - t
    return (rem * vesting_amount) // vesting_period_s

# convert_to_shares(asset_amount: int, total_assets: int, unvested: int, total_supply: int) -> int
# Converts a deposit token amount (e.g., USDv with 9 decimals) to sUSDv shares using effective assets (excludes `unvested`).
def convert_to_shares(asset_amount: int, total_assets: int, unvested: int, total_supply: int) -> int:
    if total_assets == 0:
        return asset_amount
    ta = total_assets - unvested
    return (asset_amount * total_supply) // ta

# convert_to_assets(shares_amount: int, total_assets: int, unvested: int, total_supply: int) -> int
# Converts sUSDv shares back to deposit token amount using effective assets (excludes `unvested`).
def convert_to_assets(shares_amount: int, total_assets: int, unvested: int, total_supply: int) -> int:
    if total_supply == 0:
        return shares_amount
    ta = total_assets - unvested
    return (shares_amount * ta) // total_supply

# deposit_to_usdv(token_amount: int, token_decimals: int, deposit_rate_q9: int) -> int
# Converts an asset deposit (token_amount @ token_decimals) into USDv with 9 decimals using a Q9 deposit rate.
def deposit_to_usdv(token_amount: int, token_decimals: int, deposit_rate_q9: int) -> int:
    # normalize to 9 decimals
    adj = token_amount if token_decimals == 9 else token_amount * (10 ** (9 - token_decimals))
    return (adj * deposit_rate_q9) // (10**9)

# redeem_to_token(usdv_amount_q9: int, token_decimals: int, redeem_rate_q9: int) -> int
# Converts USDv (9 decimals) back to a token amount at token_decimals using a Q9 redeem rate.
def redeem_to_token(usdv_amount_q9: int, token_decimals: int, redeem_rate_q9: int) -> int:
    collateral = (usdv_amount_q9 * redeem_rate_q9) // (10**9)
    return collateral if token_decimals >= 9 else collateral // (10 ** (9 - token_decimals))
