/** Safe provider failure. Messages must not contain response bodies, endpoint credentials or API keys. */
public class LlmException extends Exception {
    public LlmException(String message) { super(message); }
    public LlmException(String message, Throwable cause) { super(message, cause); }
}
