import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Duration;
import java.util.Properties;

/** Non-secret desktop preferences. Provider credentials are stored separately by CredentialStore. */
public final class AppSettings {
    private final Path directory, file;
    public boolean offline = true, sendDetail = true;
    public String provider = "ANTHROPIC";
    public String endpoint = "https://api.anthropic.com/v1/messages";
    public String model = "claude-sonnet-4-5";
    public int timeoutSeconds = 30;

    public AppSettings(Path directory) {
        this.directory = directory; this.file = directory.resolve("settings.properties");
        load();
    }
    public void save() {
        Properties properties = new Properties();
        properties.setProperty("offline", Boolean.toString(offline));
        properties.setProperty("sendDetail", Boolean.toString(sendDetail));
        properties.setProperty("provider", provider);
        properties.setProperty("endpoint", endpoint);
        properties.setProperty("model", model);
        properties.setProperty("timeoutSeconds", Integer.toString(timeoutSeconds));
        try {
            Files.createDirectories(directory);
            try (OutputStream out = Files.newOutputStream(file, StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING)) {
                properties.store(out, "CalcScope preferences; no credentials are stored here");
            }
        } catch (IOException e) { throw new IllegalStateException("Could not save CalcScope settings.", e); }
    }
    public LlmProvider buildProvider(char[] key) {
        InputValidator.validateEndpoint(endpoint); InputValidator.validateModel(model);
        HttpLlmProvider.Format format = provider.equalsIgnoreCase("ANTHROPIC")
                ? HttpLlmProvider.Format.ANTHROPIC : HttpLlmProvider.Format.OPENAI;
        return new HttpLlmProvider(format, endpoint, model, key, Duration.ofSeconds(Math.max(1, Math.min(120, timeoutSeconds))));
    }
    private void load() {
        if (!Files.isRegularFile(file)) return;
        Properties properties = new Properties();
        try (InputStream in = Files.newInputStream(file)) { properties.load(in); }
        catch (IOException e) { throw new IllegalStateException("Could not read CalcScope settings.", e); }
        offline = Boolean.parseBoolean(properties.getProperty("offline", "true"));
        sendDetail = Boolean.parseBoolean(properties.getProperty("sendDetail", "true"));
        String selected = properties.getProperty("provider", provider);
        if (selected.matches("ANTHROPIC|OPENAI|OLLAMA")) provider = selected;
        String candidate = properties.getProperty("endpoint", endpoint);
        try { InputValidator.validateEndpoint(candidate); endpoint = candidate; }
        catch (IllegalArgumentException ignored) { endpoint = "https://api.anthropic.com/v1/messages"; }
        String candidateModel = properties.getProperty("model", model);
        try { InputValidator.validateModel(candidateModel); model = candidateModel; }
        catch (IllegalArgumentException ignored) { model = "claude-sonnet-4-5"; }
        try { timeoutSeconds = Math.max(1, Math.min(120, Integer.parseInt(properties.getProperty("timeoutSeconds", "30")))); }
        catch (NumberFormatException ignored) { timeoutSeconds = 30; }
    }
}
