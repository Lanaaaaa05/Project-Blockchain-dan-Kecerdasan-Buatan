// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title StudyCredit (SDC)
/// @notice Token ERC-20 kredit kontribusi mahasiswa. UTS Teknologi Blockchain TIM4201, Kasus A.
/// @dev Perilaku transfer, approve, allowance, dan transferFrom mengikuti OpenZeppelin ERC20 apa adanya.
///      Tidak ada cap maupun burning. decimals() memakai bawaan OpenZeppelin = 18.
contract StudyCredit is ERC20, Ownable {
    /// @notice Dilempar ketika mintCredit dipanggil dengan amount nol.
    error ZeroAmount();

    /// @param initialOwner administrator kontrak sekaligus penerima supply awal 1.000 SDC.
    constructor(address initialOwner)
        ERC20("StudyCredit", "SDC")
        Ownable(initialOwner)
    {
        _mint(initialOwner, 1000 * 10 ** decimals());
    }

    /// @notice Menerbitkan token baru; hanya administrator, amount harus > 0.
    /// @param to penerima token baru.
    /// @param amount jumlah dalam unit terkecil (1 SDC = 10**18).
    function mintCredit(address to, uint256 amount) external onlyOwner {
        if (amount == 0) revert ZeroAmount();
        _mint(to, amount);
    }
}
