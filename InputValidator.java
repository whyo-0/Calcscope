import java.net.URI;
import java.net.URISyntaxException;
import java.util.ArrayList;

/** Validation shared by the Java user interface, providers and generated signal inputs. */
public final class InputValidator {
    private InputValidator() { }

    public static double[] parseCoefficients(String input) {
        if (input == null || input.trim().isEmpty()) throw new IllegalArgumentException("Enter at least one coefficient.");
        String[] tokens = input.trim().split("[,\\s]+");
        if (tokens.length > 8) throw new IllegalArgumentException("Use no more than 8 coefficients.");
        ArrayList<Double> values = new ArrayList<>();
        for (String token : tokens) {
            try {
                double value = Double.parseDouble(token);
                if (!Double.isFinite(value)) throw new IllegalArgumentException("Coefficients must be finite numbers.");
                values.add(value);
            } catch (NumberFormatException e) {
                throw new IllegalArgumentException("Invalid coefficient: " + token, e);
            }
        }
        double[] result = new double[values.size()];
        for (int i = 0; i < result.length; i++) result[i] = values.get(i);
        return result;
    }

    public static String sanitizeQuestion(String question) {
        if (question == null) throw new IllegalArgumentException("Enter a question.");
        StringBuilder clean = new StringBuilder(Math.min(question.length(), 500));
        for (int i = 0; i < question.length(); i++) {
            char c = question.charAt(i);
            if (c == '<' || c == '>') continue;
            if (Character.isISOControl(c) && c != '\n' && c != '\t') continue;
            clean.append(c);
        }
        String normalized = clean.toString().replaceAll("[\\t ]+", " ").replaceAll("\\n{3,}", "\n\n").trim();
        if (normalized.isEmpty()) throw new IllegalArgumentException("Enter a non-empty question.");
        return normalized.length() > 500 ? normalized.substring(0, 500) : normalized;
    }

    public static void validateEndpoint(String endpoint) {
        if (endpoint == null || endpoint.isBlank()) throw new IllegalArgumentException("Endpoint is required.");
        final URI uri;
        try { uri = new URI(endpoint.trim()); }
        catch (URISyntaxException e) { throw new IllegalArgumentException("Endpoint must be a valid URL.", e); }
        String scheme = uri.getScheme(), host = uri.getHost();
        if (scheme == null || host == null || uri.getUserInfo() != null || uri.getFragment() != null)
            throw new IllegalArgumentException("Endpoint must be an HTTP(S) URL without embedded credentials or fragments.");
        boolean local = host.equalsIgnoreCase("localhost") || host.equals("127.0.0.1") || host.equals("::1");
        if (!(scheme.equalsIgnoreCase("https") || (local && scheme.equalsIgnoreCase("http"))))
            throw new IllegalArgumentException("Use HTTPS, or HTTP only for localhost.");
    }

    public static void validateModel(String model) {
        if (model == null || !model.matches("[A-Za-z0-9][A-Za-z0-9._:/-]{0,99}"))
            throw new IllegalArgumentException("Model name contains unsupported characters.");
    }
}
