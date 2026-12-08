// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

/// @notice Kontrak latihan; siapa pun boleh mengubah pesan.
contract HelloWorld {
    string private message;

    constructor() {
        message = "Hello, Blockchain!";
    }

    function getMessage() public view returns (string memory) {
        return message;
    }

    function setMessage(string calldata newMessage) public {
        message = newMessage;
    }
}
