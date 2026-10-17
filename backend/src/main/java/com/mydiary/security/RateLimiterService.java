package com.mydiary.security;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RateLimiterService {

    private final Map<String, Deque<Instant>> requestLog = new ConcurrentHashMap<>();
    private final int MAX_REQUESTS = 15;
    private final long WINDOW_SECONDS = 60;

    public synchronized boolean isAllowed(String key) {
        Instant now = Instant.now();
        Instant windowStart = now.minusSeconds(WINDOW_SECONDS);

        Deque<Instant> timestamps = requestLog.computeIfAbsent(key, k -> new ArrayDeque<>());

        // Purge timestamps older than the window
        while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(windowStart)) {
            timestamps.pollFirst();
        }

        if (timestamps.size() < MAX_REQUESTS) {
            timestamps.addLast(now);
            return true;
        }

        return false;
    }

    public void clear(String key) {
        requestLog.remove(key);
    }
}
