import time

def get_unvested_amount(vesting_amount: int, last_dist_unix: int, vesting_period_s: int, now: int | None = None) -> int:
    if vesting_amount == 0: return 0
    now = int(now if now is not None else time.time())
    t = now - last_dist_unix
    if t >= vesting_period_s: return 0
    rem = vesting_period_s - t
    return (rem * vesting_amount) // vesting_period_s

def convert_to_shares(asset_amount: int, total_assets: int, unvested: int, total_supply: int) -> int:
    if total_assets == 0: return asset_amount
    ta = total_assets - unvested
    return (asset_amount * total_supply) // ta

def convert_to_assets(shares_amount: int, total_assets: int, unvested: int, total_supply: int) -> int:
    if total_supply == 0: return shares_amount
    ta = total_assets - unvested
    return (shares_amount * ta) // total_supply
