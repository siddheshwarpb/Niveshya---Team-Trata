package com.niveshya.dto;

import lombok.Data;

@Data
public class AuthRequest {
    private String email;
    private String password;
}
