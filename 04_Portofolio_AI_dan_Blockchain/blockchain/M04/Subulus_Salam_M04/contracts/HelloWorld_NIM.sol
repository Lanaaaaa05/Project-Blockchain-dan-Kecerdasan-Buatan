// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

/// @notice Varian HelloWorld: pesan awal berupa salam studio yang memuat NIM.
/// @dev Ganti 246651014 dengan NIM Anda sebelum compile di Remix.
contract HelloWorldNIM {
    string private message;

    constructor() {
        message = "Halo Studio POLNES - NIM 246651014";
    }

    function getMessage() public view returns (string memory) {
        return message;
    }

    function setMessage(string calldata newMessage) public {
        message = newMessage;
    }
}
