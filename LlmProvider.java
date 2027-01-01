/** Synchronous provider contract; LlmService owns asynchronous execution. */
public interface LlmProvider {
    String name();
    String complete(String system, String user) throws LlmException;
}
