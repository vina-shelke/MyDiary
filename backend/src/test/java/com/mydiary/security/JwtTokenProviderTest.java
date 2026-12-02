package com.mydiary.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtTokenProviderTest {

    @Test
    void rejectsNullOrBlankSecret() {
        assertThrows(IllegalStateException.class, () -> new JwtTokenProvider(null, 604800000L));
        assertThrows(IllegalStateException.class, () -> new JwtTokenProvider("", 604800000L));
        assertThrows(IllegalStateException.class, () -> new JwtTokenProvider("   ", 604800000L));
    }

    @Test
    void rejectsShortSecretUnder32Bytes() {
        assertThrows(IllegalStateException.class, () -> new JwtTokenProvider("too-short-secret-31-bytes-12345", 604800000L));
    }

    @Test
    void acceptsValid32PlusByteSecretAndGeneratesToken() {
        JwtTokenProvider provider = new JwtTokenProvider(
                "valid-unit-test-secret-key-at-least-32-bytes",
                604800000L
        );
        String token = provider.generateToken(1L, "test@example.com");
        assertTrue(provider.validateToken(token));
        assertEquals(1L, provider.getUserIdFromToken(token));
        assertEquals("test@example.com", provider.getEmailFromToken(token));
    }
}
