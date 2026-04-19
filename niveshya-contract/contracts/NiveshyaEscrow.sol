// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * NiveshyaEscrow
 *
 * Investors deposit ETH into this contract via MetaMask.
 * Only the authorised backend oracle (Spring Boot wallet) can call
 * releaseTranche() to release funds to the startup wallet.
 *
 * Deployed on: Ethereum Sepolia Testnet
 */
contract NiveshyaEscrow {

    address public owner;          // Deployer
    address public oracleBackend;  // Spring Boot backend wallet
    address public startupWallet;  // Receives funds on milestone release

    event Deposited(address indexed investor, uint256 amount);
    event TrancheReleased(uint256 amount, string milestoneId, address indexed to);
    event OracleUpdated(address indexed oldOracle, address indexed newOracle);
    event StartupWalletUpdated(address indexed oldWallet, address indexed newWallet);

    modifier onlyOracle() {
        require(msg.sender == oracleBackend, "NiveshyaEscrow: Only oracle backend can call this");
        _;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "NiveshyaEscrow: Only owner");
        _;
    }

    constructor(address _oracleBackend, address _startupWallet) {
        require(_oracleBackend != address(0), "Invalid oracle address");
        require(_startupWallet != address(0), "Invalid startup wallet");
        owner = msg.sender;
        oracleBackend = _oracleBackend;
        startupWallet = _startupWallet;
    }

    /**
     * Investors call this via MetaMask to deposit ETH into escrow.
     */
    function deposit() external payable {
        require(msg.value > 0, "Must send ETH");
        emit Deposited(msg.sender, msg.value);
    }

    /**
     * Called by Spring Boot oracle when admin approves a milestone.
     * Transfers amountWei from this contract to startupWallet.
     *
     * @param amountWei  Amount in Wei to release (e.g. 10000000000000000 = 0.01 ETH)
     */
    function releaseTranche(uint256 amountWei) external onlyOracle {
        require(amountWei > 0, "Amount must be > 0");
        require(address(this).balance >= amountWei, "Insufficient contract balance");

        (bool success, ) = startupWallet.call{value: amountWei}("");
        require(success, "ETH transfer to startup wallet failed");

        emit TrancheReleased(amountWei, "milestone", startupWallet);
    }

    /**
     * View the current contract balance (total deposited - released).
     */
    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }

    /**
     * Owner can rotate the oracle backend address (e.g. key rotation).
     */
    function setOracleBackend(address _newOracle) external onlyOwner {
        require(_newOracle != address(0), "Invalid address");
        emit OracleUpdated(oracleBackend, _newOracle);
        oracleBackend = _newOracle;
    }

    /**
     * Owner can update the startup wallet (e.g. startup changes wallet).
     */
    function setStartupWallet(address _newWallet) external onlyOwner {
        require(_newWallet != address(0), "Invalid address");
        emit StartupWalletUpdated(startupWallet, _newWallet);
        startupWallet = _newWallet;
    }

    // Accept plain ETH transfers as deposits
    receive() external payable {
        emit Deposited(msg.sender, msg.value);
    }
}
