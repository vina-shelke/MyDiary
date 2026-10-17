package com.mydiary.service;

import com.mydiary.dto.VaultDto;
import com.mydiary.entity.User;
import com.mydiary.entity.UserVault;
import com.mydiary.exception.BadRequestException;
import com.mydiary.exception.ResourceNotFoundException;
import com.mydiary.repository.UserRepository;
import com.mydiary.repository.UserVaultRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VaultService {

    private final UserVaultRepository vaultRepository;
    private final UserRepository userRepository;

    public VaultService(UserVaultRepository vaultRepository, UserRepository userRepository) {
        this.vaultRepository = vaultRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public VaultDto.Response getVault(Long userId) {
        return vaultRepository.findByUserId(userId)
                .map(v -> new VaultDto.Response(
                        true,
                        v.getEncryptedVaultKey(),
                        v.getKeyNonce(),
                        v.getKdfSalt(),
                        v.getKdfAlgorithm(),
                        v.getKdfIterations(),
                        v.getVaultVersion(),
                        v.getUpdatedAt()
                ))
                .orElse(new VaultDto.Response(false));
    }

    @Transactional
    public VaultDto.Response setupVault(Long userId, VaultDto.SetupRequest request) {
        if (vaultRepository.existsByUserId(userId)) {
            throw new BadRequestException("Private Vault has already been initialized for this account.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        UserVault vault = new UserVault(
                user,
                request.getEncryptedVaultKey(),
                request.getKeyNonce(),
                request.getKdfSalt(),
                request.getKdfAlgorithm(),
                request.getKdfIterations(),
                request.getVaultVersion()
        );

        UserVault saved = vaultRepository.save(vault);

        return new VaultDto.Response(
                true,
                saved.getEncryptedVaultKey(),
                saved.getKeyNonce(),
                saved.getKdfSalt(),
                saved.getKdfAlgorithm(),
                saved.getKdfIterations(),
                saved.getVaultVersion(),
                saved.getUpdatedAt()
        );
    }

    @Transactional
    public VaultDto.Response rewrapVault(Long userId, VaultDto.RewrapRequest request) {
        UserVault vault = vaultRepository.findByUserId(userId)
                .orElseThrow(() -> new BadRequestException("No vault initialized. Please setup vault first."));

        vault.setEncryptedVaultKey(request.getEncryptedVaultKey());
        vault.setKeyNonce(request.getKeyNonce());
        vault.setKdfSalt(request.getKdfSalt());
        if (request.getKdfAlgorithm() != null) vault.setKdfAlgorithm(request.getKdfAlgorithm());
        if (request.getKdfIterations() != null) vault.setKdfIterations(request.getKdfIterations());
        if (request.getVaultVersion() != null) vault.setVaultVersion(request.getVaultVersion());

        UserVault updated = vaultRepository.save(vault);

        return new VaultDto.Response(
                true,
                updated.getEncryptedVaultKey(),
                updated.getKeyNonce(),
                updated.getKdfSalt(),
                updated.getKdfAlgorithm(),
                updated.getKdfIterations(),
                updated.getVaultVersion(),
                updated.getUpdatedAt()
        );
    }
}
