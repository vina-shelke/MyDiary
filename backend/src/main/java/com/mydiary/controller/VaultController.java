package com.mydiary.controller;

import com.mydiary.dto.VaultDto;
import com.mydiary.security.UserPrincipal;
import com.mydiary.service.VaultService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/vault")
public class VaultController {

    private final VaultService vaultService;

    public VaultController(VaultService vaultService) {
        this.vaultService = vaultService;
    }

    @GetMapping
    public ResponseEntity<VaultDto.Response> getVault(@AuthenticationPrincipal UserPrincipal currentUser) {
        VaultDto.Response response = vaultService.getVault(currentUser.getId());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/setup")
    public ResponseEntity<VaultDto.Response> setupVault(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @Valid @RequestBody VaultDto.SetupRequest request) {
        VaultDto.Response response = vaultService.setupVault(currentUser.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/rewrap")
    public ResponseEntity<VaultDto.Response> rewrapVault(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @Valid @RequestBody VaultDto.RewrapRequest request) {
        VaultDto.Response response = vaultService.rewrapVault(currentUser.getId(), request);
        return ResponseEntity.ok(response);
    }
}
