// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20}
    from "@openzeppelin/contracts@5.0.2/token/ERC20/ERC20.sol";
import {ERC20Burnable}
    from "@openzeppelin/contracts@5.0.2/token/ERC20/extensions/ERC20Burnable.sol";
import {ERC20Capped}
    from "@openzeppelin/contracts@5.0.2/token/ERC20/extensions/ERC20Capped.sol";
import {Ownable}
    from "@openzeppelin/contracts@5.0.2/access/Ownable.sol";

contract MediaCoin is ERC20, ERC20Burnable, ERC20Capped, Ownable {
    event RewardIssued(
        address indexed recipient,
        uint256 amount,
        bytes32 indexed referenceId
    );

    constructor(address initialOwner)
        ERC20("MediaCoin", "MDC")
        ERC20Capped(1_000_000 * 10 ** 18)
        Ownable(initialOwner)
    {
        _mint(initialOwner, 100_000 * 10 ** 18);
    }

    function reward(
        address recipient,
        uint256 amount,
        bytes32 referenceId
    ) external onlyOwner {
        require(amount > 0, "Zero reward");
        _mint(recipient, amount);
        emit RewardIssued(recipient, amount, referenceId);
    }

    function _update(address from, address to, uint256 value)
        internal
        override(ERC20, ERC20Capped)
    {
        super._update(from, to, value);
    }
}
