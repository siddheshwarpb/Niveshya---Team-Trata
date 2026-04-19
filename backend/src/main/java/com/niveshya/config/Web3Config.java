package com.niveshya.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.http.HttpService;

/**
 * Web3j configuration — provides Web3j client and Credentials beans.
 * The Credentials are backed by the oracle/backend wallet private key
 * that is authorised as oracleBackend in the smart contract.
 */
@Configuration
public class Web3Config {

    @Value("${alchemy.url}")
    private String alchemyUrl;

    @Value("${wallet.private.key}")
    private String privateKey;

    /**
     * Web3j HTTP client connected to Alchemy Sepolia RPC.
     */
    @Bean
    public Web3j web3j() {
        return Web3j.build(new HttpService(alchemyUrl));
    }

    /**
     * Ethereum credentials derived from the backend wallet private key.
     * This wallet must be funded with Sepolia ETH for gas and must be
     * registered as the oracleBackend address in the smart contract.
     */
    @Bean
    public Credentials credentials() {
        return Credentials.create(privateKey);
    }
}
