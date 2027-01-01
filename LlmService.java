import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicLong;
import java.util.function.Consumer;
import java.util.function.Supplier;

/** Runs provider calls off the UI thread and suppresses callbacks from superseded requests. */
public final class LlmService {
    public record Result(String text, boolean fromLlm, String note) { }
    private final RateLimiter limiter;
    private final ExecutorService executor = Executors.newCachedThreadPool(r -> {
        Thread thread = new Thread(r, "calcscope-llm"); thread.setDaemon(true); return thread;
    });
    private final AtomicLong generation = new AtomicLong();
    private volatile LlmProvider provider;
    private volatile Future<?> active;

    public LlmService(LlmProvider provider, RateLimiter limiter) {
        if (limiter == null) throw new IllegalArgumentException("Rate limiter is required.");
        this.provider = provider; this.limiter = limiter;
    }
    public boolean isOnline() { return provider != null; }
    public void setProvider(LlmProvider provider) { this.provider = provider; }

    public void submit(String data, String question, Supplier<String> fallback, Consumer<Result> callback) {
        if (fallback == null || callback == null) throw new IllegalArgumentException("Fallback and callback are required.");
        long current = generation.incrementAndGet();
        Future<?> old = active;
        if (old != null) old.cancel(true);
        active = executor.submit(() -> {
            Result result;
            LlmProvider selected = provider;
            if (selected == null) result = local(fallback, "Offline");
            else if (!limiter.tryAcquire()) result = local(fallback, "Rate limit reached");
            else {
                try {
                    String response = sanitize(selected.complete("You are CalcScope's engineering tutor. Use supplied measurements as computed facts; distinguish assumptions from verified calculations.\n\n" + safe(data),
                            InputValidator.sanitizeQuestion(question)));
                    result = response.isBlank() ? local(fallback, "Empty provider reply; local analysis used")
                            : new Result(response, true, selected.name());
                } catch (Exception e) {
                    result = local(fallback, "Provider unavailable; local analysis used");
                }
            }
            if (generation.get() == current && !Thread.currentThread().isInterrupted()) callback.accept(result);
        });
    }

    private static Result local(Supplier<String> fallback, String note) {
        try { return new Result(sanitize(fallback.get()), false, note); }
        catch (RuntimeException e) {
            String reason = e.getMessage();
            return new Result("Local explanation failed" + (reason == null || reason.isBlank() ? "." : ": " + reason), false, note);
        }
    }
    private static String safe(String value) { return value == null ? "" : value; }
    public static String sanitize(String text) {
        if (text == null) return "";
        StringBuilder clean = new StringBuilder(Math.min(text.length(), 4000));
        boolean truncated = false;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (!Character.isISOControl(c) || c == '\n' || c == '\t') {
                if (clean.length() == 4000) { truncated = true; break; }
                clean.append(c);
            }
        }
        String result = clean.toString().replaceAll("[\\t ]+", " ").replaceAll("\\n{3,}", "\n\n").trim();
        return truncated ? result + "..." : result;
    }
    public void shutdown() {
        generation.incrementAndGet();
        Future<?> old = active;
        if (old != null) old.cancel(true);
        executor.shutdownNow();
        LlmProvider p = provider; provider = null;
        if (p instanceof HttpLlmProvider) ((HttpLlmProvider) p).close();
    }
}
