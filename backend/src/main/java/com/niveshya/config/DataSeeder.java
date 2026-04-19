package com.niveshya.config;

import com.niveshya.dto.RegisterRequest;
import com.niveshya.service.AuthService;
import com.niveshya.repository.*;
import com.niveshya.model.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import java.time.LocalDateTime;

@Component
public class DataSeeder implements CommandLineRunner {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepo;
    
    @Autowired
    private StartupProfileRepository startupRepo;
    
    @Autowired
    private InvestorProfileRepository investorRepo;
    
    @Autowired
    private MilestoneRepository milestoneRepo;

    @Override
    public void run(String... args) throws Exception {
        // Only seed if empty
        if (userRepo.count() == 0) {
            System.out.println("Seeding database with demo login accounts...");

            seedUser("Admin Demo", "demo.admin@trustseed.in", "Demo@1234", "ADMIN");
            
            User startupUser = seedUser("Startup Demo", "demo.startup@trustseed.in", "Demo@1234", "STARTUP");
            if(startupUser != null) {
                StartupProfile sp = new StartupProfile();
                sp.setUser(startupUser);
                sp.setCompanyName("AgroMitra Tech");
                sp.setRegistrationNumber("U72900MH2021PTC355555");
                sp.setPitchDeckUrl("https://agromitra.com/deck.pdf");
                sp.setFundingGoalWei("5000000000000000000"); // 5 ETH
                sp.setTrustScore(85);
                sp.setVerificationStatus("VERIFIED");
                sp.setWalletAddress("0xStartupWalletAddressHere");
                startupRepo.save(sp);
                
                Milestone m1 = new Milestone();
                m1.setStartupProfile(sp);
                m1.setTitle("MVP Development");
                m1.setDescription("Build the initial prototype of IoT sensor.");
                m1.setAmountWei("1000000000000000000"); // 1 ETH
                m1.setDeadline(LocalDateTime.now().plusMonths(2));
                m1.setStatus("APPROVED");
                milestoneRepo.save(m1);
                
                Milestone m2 = new Milestone();
                m2.setStartupProfile(sp);
                m2.setTitle("Beta Testing");
                m2.setDescription("Field testing with 100 farmers in Maharashtra.");
                m2.setAmountWei("2000000000000000000"); // 2 ETH
                m2.setDeadline(LocalDateTime.now().plusMonths(5));
                m2.setStatus("PENDING");
                milestoneRepo.save(m2);
            }

            User investorUser = seedUser("Investor Demo", "demo.investor@trustseed.in", "Demo@1234", "INVESTOR");
            if(investorUser != null) {
                InvestorProfile ip = new InvestorProfile();
                ip.setUser(investorUser);
                ip.setWalletAddress("0xInvestorWalletAddressHere");
                ip.setTotalInvestedWei("1500000000000000000"); // 1.5 ETH
                investorRepo.save(ip);
            }

            System.out.println("✅ Data seeding complete!");
        }
    }

    private User seedUser(String name, String email, String password, String role) {
        try {
            RegisterRequest req = new RegisterRequest();
            req.setName(name);
            req.setEmail(email);
            req.setPassword(password);
            req.setPhone("9999999999");
            req.setRole(role);
            authService.register(req);
            return userRepo.findByEmail(email).orElse(null);
        } catch (Exception e) {
            System.out.println("Failed to seed " + email + ": " + e.getMessage());
        }
        return null;
    }
}
