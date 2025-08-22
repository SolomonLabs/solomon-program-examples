/**
 * Vault Program IDL in camelCase format in order to be used in JS/TS.
 * Note that this is only a type helper and is not the actual IDL.
 * This file was has been generated using create-frontend-artifacts yarn script.
 */
export type Vault = {
    address: "D4AiKFxjZBrhd6MeRAAj6wNxFcZJuRMBrXW9UpqeS8Ax";
    metadata: {
        name: "vault Program";
        version: "0.1.0";
        spec: "0.1.0";
        description: "Solomon Labs vault program for minting and redeeming USDv.";
    };
    instructions: [
        {
            name: "deposit";
            discriminator: [242, 35, 198, 137, 82, 225, 242, 182];
            accounts: [
                {
                    name: "systemProgram";
                    address: "11111111111111111111111111111111";
                },
                {
                    name: "tokenProgram";
                    address: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
                },
                {
                    name: "programCollateral";
                    docs: ["The program owned collateral"];
                    writable: true;
                    pda: {
                        seeds: [
                            {
                                kind: "const";
                                value: [116, 111, 107, 101, 110, 45, 97, 99, 99, 111, 117, 110, 116];
                            },
                            {
                                kind: "account";
                                path: "collateral_token_mint";
                            }
                        ];
                    };
                },
                {
                    name: "callerCollateral";
                    docs: ["The caller owned collateral"];
                    writable: true;
                },
                {
                    name: "callerVaultToken";
                    docs: ["The caller owned vault token account"];
                    writable: true;
                },
                {
                    name: "exchangeRate";
                    pda: {
                        seeds: [
                            {
                                kind: "const";
                                value: [101, 120, 99, 104, 97, 110, 103, 101, 45, 114, 97, 116, 101];
                            },
                            {
                                kind: "account";
                                path: "collateral_token_mint";
                            }
                        ];
                    };
                },
                {
                    name: "userPermissions";
                    writable: true;
                    pda: {
                        seeds: [
                            {
                                kind: "const";
                                value: [118, 97, 117, 108, 116, 45, 115, 116, 97, 116, 101];
                            },
                            {
                                kind: "account";
                                path: "minter";
                            }
                        ];
                    };
                },
                {
                    name: "vaultTokenMint";
                    writable: true;
                    pda: {
                        seeds: [
                            {
                                kind: "const";
                                value: [109, 105, 110, 116];
                            }
                        ];
                    };
                },
                {
                    name: "collateralTokenMint";
                    docs: [
                        "The collateral token mint address,",
                        "we dont need any contraints here becauase we also need an exchange rate address",
                        "that is owned by this program and associated with this mint"
                    ];
                    writable: true;
                },
                {
                    name: "vaultState";
                    writable: true;
                    pda: {
                        seeds: [
                            {
                                kind: "const";
                                value: [118, 97, 117, 108, 116, 45, 115, 116, 97, 116, 101];
                            }
                        ];
                    };
                },
                {
                    name: "minter";
                    writable: true;
                    signer: true;
                }
            ];
            args: [
                {
                    name: "collat";
                    type: "u64";
                }
            ];
        },
        {
            name: "redeem";
            discriminator: [184, 12, 86, 149, 70, 196, 97, 225];
            accounts: [
                {
                    name: "systemProgram";
                    address: "11111111111111111111111111111111";
                },
                {
                    name: "tokenProgram";
                    address: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
                },
                {
                    name: "programCollateral";
                    docs: ["The program owned collateral"];
                    writable: true;
                    pda: {
                        seeds: [
                            {
                                kind: "const";
                                value: [116, 111, 107, 101, 110, 45, 97, 99, 99, 111, 117, 110, 116];
                            },
                            {
                                kind: "account";
                                path: "collateral_token_mint";
                            }
                        ];
                    };
                },
                {
                    name: "callerCollateral";
                    docs: ["The caller owned collateral"];
                    writable: true;
                },
                {
                    name: "callerVaultToken";
                    docs: ["The caller owned vault token account"];
                    writable: true;
                },
                {
                    name: "exchangeRate";
                    pda: {
                        seeds: [
                            {
                                kind: "const";
                                value: [101, 120, 99, 104, 97, 110, 103, 101, 45, 114, 97, 116, 101];
                            },
                            {
                                kind: "account";
                                path: "collateral_token_mint";
                            }
                        ];
                    };
                },
                {
                    name: "userPermissions";
                    writable: true;
                    pda: {
                        seeds: [
                            {
                                kind: "const";
                                value: [118, 97, 117, 108, 116, 45, 115, 116, 97, 116, 101];
                            },
                            {
                                kind: "account";
                                path: "redeemer";
                            }
                        ];
                    };
                },
                {
                    name: "vaultTokenMint";
                    writable: true;
                    pda: {
                        seeds: [
                            {
                                kind: "const";
                                value: [109, 105, 110, 116];
                            }
                        ];
                    };
                },
                {
                    name: "vaultState";
                    writable: true;
                    pda: {
                        seeds: [
                            {
                                kind: "const";
                                value: [118, 97, 117, 108, 116, 45, 115, 116, 97, 116, 101];
                            }
                        ];
                    };
                },
                {
                    name: "redeemer";
                    writable: true;
                    signer: true;
                },
                {
                    name: "collateralTokenMint";
                    docs: [
                        "The collateral token mint address,",
                        "we dont need any contraints here becauase we also need an exchange rate address",
                        "that is owned by this program and associated with this mint"
                    ];
                    writable: true;
                }
            ];
            args: [
                {
                    name: "amt";
                    type: "u64";
                }
            ];
        }
    ];
    accounts: [
        {
            name: "exchangeRate";
            discriminator: [228, 245, 195, 3, 212, 128, 10, 150];
        },
        {
            name: "permissions";
            discriminator: [197, 143, 173, 92, 111, 50, 127, 223];
        },
        {
            name: "vaultState";
            discriminator: [228, 196, 82, 165, 98, 210, 235, 152];
        }
    ];
    events: [
        {
            name: "depositEvent";
            discriminator: [120, 248, 61, 83, 31, 142, 107, 144];
        },
        {
            name: "redeemEvent";
            discriminator: [90, 114, 83, 146, 212, 26, 217, 59];
        }
    ];
    errors: [
        {
            code: 6000;
            name: "notAnApprovedMinter";
            msg: "The provided account is not an approved minter";
        },
        {
            code: 6001;
            name: "notAnApprovedRedeemer";
            msg: "The provided account is not an approved redeemer";
        },
        {
            code: 6010;
            name: "minterNotWhitelisted";
            msg: "The minter is not whitelisted";
        },
        {
            code: 6012;
            name: "redeemerNotWhitelisted";
            msg: "The redeemer is not whitelisted";
        },
        {
            code: 6015;
            name: "maxMintExceeded";
            msg: "Max mint for this block has been exceeded";
        },
        {
            code: 6016;
            name: "maxRedeemExceeded";
            msg: "Max redeem for this block has been exceeded";
        },
        {
            code: 6017;
            name: "assetNotSupported";
            msg: "Asset not supported by mint vault";
        }
    ];
    types: [
        {
            name: "depositEvent";
            type: {
                kind: "struct";
                fields: [
                    {
                        name: "who";
                        type: "pubkey";
                    },
                    {
                        name: "tokenMint";
                        type: "pubkey";
                    },
                    {
                        name: "amt";
                        type: "u64";
                    },
                    {
                        name: "collat";
                        type: "u64";
                    }
                ];
            };
        },
        {
            name: "exchangeRate";
            type: {
                kind: "struct";
                fields: [
                    {
                        name: "asset";
                        type: "pubkey";
                    },
                    {
                        name: "depositRate";
                        docs: ["The deposit rate is defined in scaled units of stable coin per asset coin", "(1e9)"];
                        type: "u64";
                    },
                    {
                        name: "redeemRate";
                        docs: ["The redeem rate is defined in scaled units of asset coin per stable coin"];
                        type: "u64";
                    }
                ];
            };
        },
        {
            name: "permissions";
            type: {
                kind: "struct";
                fields: [
                    {
                        name: "key";
                        type: "pubkey";
                    },
                    {
                        name: "canMint";
                        type: "bool";
                    },
                    {
                        name: "canRedeem";
                        type: "bool";
                    }
                ];
            };
        },
        {
            name: "redeemEvent";
            type: {
                kind: "struct";
                fields: [
                    {
                        name: "who";
                        type: "pubkey";
                    },
                    {
                        name: "tokenMint";
                        type: "pubkey";
                    },
                    {
                        name: "amt";
                        type: "u64";
                    },
                    {
                        name: "collat";
                        type: "u64";
                    }
                ];
            };
        },
        {
            name: "vaultState";
            type: {
                kind: "struct";
                fields: [
                    {
                        name: "vaultTokenMint";
                        type: "pubkey";
                    },
                    {
                        name: "assetManagers";
                        type: {
                            vec: "pubkey";
                        };
                    },
                    {
                        name: "roleManagers";
                        type: {
                            vec: "pubkey";
                        };
                    },
                    {
                        name: "withdrawAddresses";
                        type: {
                            vec: "pubkey";
                        };
                    },
                    {
                        name: "admin";
                        type: "pubkey";
                    },
                    {
                        name: "bump";
                        type: "u8";
                    }
                ];
            };
        },
        {
            name: "withdrawEvent";
            type: {
                kind: "struct";
                fields: [
                    {
                        name: "who";
                        type: "pubkey";
                    },
                    {
                        name: "tokenMint";
                        type: "pubkey";
                    },
                    {
                        name: "amt";
                        type: "u64";
                    }
                ];
            };
        }
    ];
};
