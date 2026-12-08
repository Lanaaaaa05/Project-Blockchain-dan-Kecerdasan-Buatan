// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

/// @notice Penyimpanan angka latihan; tanpa kontrol akses.
contract SimpleStorage {
    uint256 private storedValue;

    function set(uint256 newValue) public {
        storedValue = newValue;
    }

    function get() public view returns (uint256) {
        return storedValue;
    }
}
