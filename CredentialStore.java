import java.nio.ByteBuffer;
import java.nio.CharBuffer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Arrays;
import javax.crypto.AEADBadTagException;
import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

/** Encrypts provider keys at rest with a passphrase-derived AES-256-GCM key. */
public final class CredentialStore {
    private static final int SALT_BYTES = 16, IV_BYTES = 12, ITERATIONS = 160_000;
    private static final SecureRandom RANDOM = new SecureRandom();
    private final Path directory;

    public CredentialStore(Path directory) { this.directory = directory; }
    public static Path defaultDir() { return Path.of(System.getProperty("user.home"), ".calcscope"); }

    public void save(String provider, char[] secret, char[] passphrase) {
        validate(provider, secret, passphrase);
        byte[] salt = new byte[SALT_BYTES], iv = new byte[IV_BYTES];
        RANDOM.nextBytes(salt); RANDOM.nextBytes(iv);
        PBEKeySpec spec = new PBEKeySpec(passphrase, salt, ITERATIONS, 256);
        try {
            byte[] key = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, iv));
            cipher.updateAAD(normalize(provider).getBytes(java.nio.charset.StandardCharsets.UTF_8));
            ByteBuffer encoded = java.nio.charset.StandardCharsets.UTF_8.newEncoder().encode(CharBuffer.wrap(secret));
            byte[] secretBytes = new byte[encoded.remaining()]; encoded.get(secretBytes);
            byte[] encrypted = cipher.doFinal(secretBytes);
            ByteBuffer payload = ByteBuffer.allocate(salt.length + iv.length + encrypted.length);
            payload.put(salt).put(iv).put(encrypted);
            Files.createDirectories(directory);
            Files.write(file(provider), payload.array(), StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING, StandardOpenOption.WRITE);
            Arrays.fill(key, (byte) 0); Arrays.fill(secretBytes, (byte) 0); Arrays.fill(encrypted, (byte) 0);
        } catch (GeneralSecurityException | java.io.IOException e) {
            throw new IllegalStateException("Could not store encrypted credentials.", e);
        } finally { spec.clearPassword(); Arrays.fill(secret, '\0'); Arrays.fill(passphrase, '\0'); }
    }

    public char[] load(String provider, char[] passphrase) throws GeneralSecurityException {
        if (!Files.isRegularFile(file(provider))) {
            if (passphrase != null) Arrays.fill(passphrase, '\0');
            return null;
        }
        if (passphrase == null || passphrase.length < 8) throw new IllegalArgumentException("Passphrase must contain at least 8 characters.");
        PBEKeySpec spec = null;
        try {
            byte[] payload = Files.readAllBytes(file(provider));
            if (payload.length <= SALT_BYTES + IV_BYTES) throw new GeneralSecurityException("Encrypted credential data is invalid.");
            ByteBuffer data = ByteBuffer.wrap(payload);
            byte[] salt = new byte[SALT_BYTES], iv = new byte[IV_BYTES], encrypted = new byte[data.remaining() - SALT_BYTES - IV_BYTES];
            data.get(salt).get(iv).get(encrypted);
            spec = new PBEKeySpec(passphrase, salt, ITERATIONS, 256);
            byte[] key = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, iv));
            cipher.updateAAD(normalize(provider).getBytes(java.nio.charset.StandardCharsets.UTF_8));
            byte[] plain = cipher.doFinal(encrypted);
            Arrays.fill(key, (byte) 0); Arrays.fill(payload, (byte) 0); Arrays.fill(encrypted, (byte) 0);
            CharBuffer decoded = java.nio.charset.StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(plain));
            char[] result = new char[decoded.remaining()]; decoded.get(result); Arrays.fill(plain, (byte) 0);
            return result;
        } catch (java.nio.file.NoSuchFileException e) {
            return null;
        } catch (AEADBadTagException e) {
            throw new GeneralSecurityException("Passphrase is incorrect or credential data was modified.", e);
        } catch (java.io.IOException e) {
            throw new GeneralSecurityException("Could not read encrypted credentials.", e);
        } finally {
            if (spec != null) spec.clearPassword();
            Arrays.fill(passphrase, '\0');
        }
    }

    public boolean exists(String provider) { return Files.isRegularFile(file(provider)); }
    public void delete(String provider) {
        try { Files.deleteIfExists(file(provider)); }
        catch (java.io.IOException e) { throw new IllegalStateException("Could not delete encrypted credentials.", e); }
    }
    private Path file(String provider) { return directory.resolve(normalize(provider).toLowerCase(java.util.Locale.ROOT) + ".enc"); }
    private static String normalize(String provider) {
        if (provider == null || !provider.matches("[A-Za-z0-9_-]{1,32}")) throw new IllegalArgumentException("Invalid provider name.");
        return provider.toUpperCase(java.util.Locale.ROOT);
    }
    private static void validate(String provider, char[] secret, char[] passphrase) {
        normalize(provider);
        if (secret == null || secret.length == 0) throw new IllegalArgumentException("Provider key is required.");
        if (passphrase == null || passphrase.length < 8) throw new IllegalArgumentException("Passphrase must contain at least 8 characters.");
    }
}
