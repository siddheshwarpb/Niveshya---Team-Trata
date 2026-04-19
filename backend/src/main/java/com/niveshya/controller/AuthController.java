package com.niveshya.controller;

import com.niveshya.dto.AuthRequest;
import com.niveshya.dto.AuthResponse;
import com.niveshya.dto.RegisterRequest;
import com.niveshya.model.User;
import com.niveshya.security.JwtUtil;
import com.niveshya.service.AuthService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @Autowired
    private JwtUtil jwtUtil;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest req) {
        try {
            User newUser = authService.register(req);
            String token = jwtUtil.generateToken(newUser.getEmail(), newUser.getRole());
            return ResponseEntity.ok(new AuthResponse(token, newUser.getEmail(), newUser.getRole(), newUser.getName()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthRequest req) {
        try {
            User user = authService.login(req.getEmail(), req.getPassword());
            String token = jwtUtil.generateToken(user.getEmail(), user.getRole());
            return ResponseEntity.ok(new AuthResponse(token, user.getEmail(), user.getRole(), user.getName()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(e.getMessage());
        }
    }
}
