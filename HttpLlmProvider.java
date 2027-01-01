import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Arrays;

/** HTTP client for Anthropic Messages and OpenAI-compatible chat-completions APIs. */
public final class HttpLlmProvider implements LlmProvider, AutoCloseable {
    public enum Format { ANTHROPIC, OPENAI }
    private final Format format;
    private final URI endpoint;
    private final String model;
    private final char[] key;
    private final Duration timeout;
    private final HttpClient client;

    public HttpLlmProvider(Format format, String endpoint, String model, char[] key, Duration timeout) {
        if (format == null || key == null || key.length == 0 || timeout == null || timeout.isZero() || timeout.isNegative())
            throw new IllegalArgumentException("Provider format, key and positive timeout are required.");
        InputValidator.validateEndpoint(endpoint);
        InputValidator.validateModel(model);
        this.format = format; this.endpoint = URI.create(endpoint.trim()); this.model = model; this.key = key.clone(); this.timeout = timeout;
        this.client = HttpClient.newBuilder().connectTimeout(timeout).build();
    }

    public String name() { return format == Format.ANTHROPIC ? "Anthropic" : "OpenAI-compatible"; }

    @Override public String complete(String system, String user) throws LlmException {
        if (system == null || user == null) throw new LlmException("Prompt is missing.");
        String body = format == Format.ANTHROPIC
                ? "{\"model\":\"" + Json.escape(model) + "\",\"max_tokens\":1024,\"system\":\"" + Json.escape(system)
                    + "\",\"messages\":[{\"role\":\"user\",\"content\":\"" + Json.escape(user) + "\"}]}"
                : "{\"model\":\"" + Json.escape(model) + "\",\"messages\":[{\"role\":\"system\",\"content\":\""
                    + Json.escape(system) + "\"},{\"role\":\"user\",\"content\":\"" + Json.escape(user) + "\"}]}";
        HttpRequest.Builder builder = HttpRequest.newBuilder(endpoint).timeout(timeout)
                .header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString(body));
        if (format == Format.ANTHROPIC) builder.header("x-api-key", new String(key)).header("anthropic-version", "2023-06-01");
        else builder.header("Authorization", "Bearer " + new String(key));
        try {
            HttpResponse<String> response = client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) throw new LlmException("HTTP " + response.statusCode());
            String text = format == Format.ANTHROPIC ? Json.extract(response.body(), "text") : Json.extract(response.body(), "content");
            if (text == null || text.isBlank()) throw new LlmException("Unexpected provider response.");
            return text;
        } catch (java.net.http.HttpTimeoutException e) {
            throw new LlmException("Provider request timed out.", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new LlmException("Provider request cancelled.", e);
        } catch (java.io.IOException e) {
            throw new LlmException("Provider unavailable.", e);
        }
    }

    @Override public void close() { Arrays.fill(key, '\0'); }
}
