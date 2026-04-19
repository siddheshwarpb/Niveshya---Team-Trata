package com.niveshya.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.web3j.abi.FunctionEncoder;
import org.web3j.abi.datatypes.Function;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.crypto.Credentials;
import org.web3j.crypto.RawTransaction;
import org.web3j.crypto.TransactionEncoder;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterName;
import org.web3j.protocol.core.methods.response.EthGetTransactionCount;
import org.web3j.protocol.core.methods.response.EthSendTransaction;
import org.web3j.utils.Numeric;

import java.math.BigInteger;
import java.util.List;

/**
 * Core blockchain service — encodes and broadcasts the releaseTranche()
 * function call to the Niveshya escrow smart contract on Sepolia.
 *
 * The oracle wallet (credentials) must be funded with Sepolia ETH and
 * must be registered as the authorised oracleBackend in the contract.
 */
@Service
public class BlockchainService {

    private static final Logger log = LoggerFactory.getLogger(BlockchainService.class);

    // Gas settings — tune if needed for mainnet; these are safe for Sepolia
    private static final BigInteger GAS_PRICE  = BigInteger.valueOf(20_000_000_000L); // 20 Gwei
    private static final BigInteger GAS_LIMIT  = BigInteger.valueOf(300_000);

    // Sepolia chain ID
    private static final long CHAIN_ID = 11155111L;

    @Autowired
    private Web3j web3j;

    @Autowired
    private Credentials credentials;

    @Value("${contract.address}")
    private String contractAddress;

    /**
     * Calls releaseTranche(uint256 amountWei) on the smart contract.
     *
     * @param amountWei Amount in Wei to release (e.g. 10^16 = 0.01 ETH)
     * @return Ethereum transaction hash (0x...)
     * @throws Exception if the node returns an error or network call fails
     */
    public String releaseTranche(BigInteger amountWei) throws Exception {
        log.info("Preparing releaseTranche({} Wei) → contract {}", amountWei, contractAddress);

        // 1. ABI-encode the function call
        Function function = new Function(
                "releaseTranche",
                List.of(new Uint256(amountWei)),
                List.of()
        );
        String encodedData = FunctionEncoder.encode(function);

        // 2. Get current nonce for the oracle wallet
        EthGetTransactionCount nonceResp = web3j.ethGetTransactionCount(
                credentials.getAddress(),
                DefaultBlockParameterName.PENDING
        ).send();
        BigInteger nonce = nonceResp.getTransactionCount();

        // 3. Build and sign the raw transaction
        RawTransaction rawTx = RawTransaction.createTransaction(
                nonce,
                GAS_PRICE,
                GAS_LIMIT,
                contractAddress,
                BigInteger.ZERO,  // no ETH value — the contract holds the funds
                encodedData
        );

        byte[] signedMessage = TransactionEncoder.signMessage(rawTx, CHAIN_ID, credentials);
        String hexSignedMessage = Numeric.toHexString(signedMessage);

        // 4. Broadcast
        EthSendTransaction response = web3j.ethSendRawTransaction(hexSignedMessage).send();

        if (response.hasError()) {
            String err = response.getError().getMessage();
            log.error("Blockchain error: {}", err);
            throw new RuntimeException("Smart contract call failed: " + err);
        }

        String txHash = response.getTransactionHash();
        log.info("Transaction sent: {}", txHash);
        return txHash;
    }

    /**
     * Returns the Sepolia Etherscan URL for a given tx hash.
     */
    public String getExplorerUrl(String txHash) {
        return "https://sepolia.etherscan.io/tx/" + txHash;
    }

    /**
     * Returns the oracle wallet address (for display / verification).
     */
    public String getOracleAddress() {
        return credentials.getAddress();
    }

    
}
