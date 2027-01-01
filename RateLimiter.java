import java.util.ArrayDeque;
import java.util.function.LongSupplier;

/** Thread-safe fixed-window request limiter with injectable monotonic time for deterministic tests. */
public final class RateLimiter {
    private final int limit;
    private final long windowMillis;
    private final LongSupplier clock;
    private final ArrayDeque<Long> requests = new ArrayDeque<>();

    public RateLimiter(int limit, long windowMillis) { this(limit, windowMillis, () -> System.nanoTime() / 1_000_000); }
    public RateLimiter(int limit, long windowMillis, LongSupplier clock) {
        if (limit < 1 || windowMillis < 1 || clock == null) throw new IllegalArgumentException("Rate limit and window must be positive.");
        this.limit = limit; this.windowMillis = windowMillis; this.clock = clock;
    }
    public synchronized boolean tryAcquire() {
        long now = clock.getAsLong();
        while (!requests.isEmpty() && now - requests.peekFirst() >= windowMillis) requests.removeFirst();
        if (requests.size() >= limit) return false;
        requests.addLast(now);
        return true;
    }
}
