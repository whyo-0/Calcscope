import java.awt.BorderLayout;
import java.awt.Component;
import java.awt.GridLayout;
import java.util.Arrays;
import java.util.function.BiConsumer;
import javax.swing.JButton;
import javax.swing.JCheckBox;
import javax.swing.JComboBox;
import javax.swing.JDialog;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JPasswordField;
import javax.swing.JTextField;
import javax.swing.SwingUtilities;

/** Desktop preferences dialog; API keys are only persisted through the encrypted credential store. */
public final class SettingsDialog {
    private SettingsDialog() { }

    public static void show(Component owner, AppSettings settings, CredentialStore credentials,
                            BiConsumer<LlmProvider, String> apply) {
        JDialog dialog = new JDialog(SwingUtilities.getWindowAncestor(owner), "CalcScope settings",
                java.awt.Dialog.ModalityType.APPLICATION_MODAL);
        JCheckBox offline = new JCheckBox("Offline mode", settings.offline);
        JCheckBox sendDetail = new JCheckBox("Include cursor and extrema details in AI context", settings.sendDetail);
        JComboBox<String> provider = new JComboBox<>(new String[] { "ANTHROPIC", "OPENAI", "OLLAMA" });
        provider.setSelectedItem(settings.provider);
        JTextField endpoint = new JTextField(settings.endpoint, 32), model = new JTextField(settings.model, 24);
        JPasswordField key = new JPasswordField(24), passphrase = new JPasswordField(24);
        JPanel fields = new JPanel(new GridLayout(0, 2, 8, 8));
        fields.add(offline); fields.add(sendDetail); fields.add(new JLabel("Provider")); fields.add(provider);
        fields.add(new JLabel("Endpoint")); fields.add(endpoint); fields.add(new JLabel("Model")); fields.add(model);
        fields.add(new JLabel("API key (optional if unlocking stored key)")); fields.add(key);
        fields.add(new JLabel("Storage passphrase (8+ characters)")); fields.add(passphrase);
        JButton save = new JButton("Save & Apply"), cancel = new JButton("Cancel");
        JPanel actions = new JPanel(); actions.add(save); actions.add(cancel);
        dialog.add(fields, BorderLayout.CENTER); dialog.add(actions, BorderLayout.SOUTH);
        cancel.addActionListener(e -> dialog.dispose());
        provider.addActionListener(e -> {
            String selected = (String) provider.getSelectedItem();
            if ("ANTHROPIC".equals(selected)) { endpoint.setText("https://api.anthropic.com/v1/messages"); model.setText("claude-sonnet-4-5"); }
            else if ("OPENAI".equals(selected)) { endpoint.setText("https://api.openai.com/v1/chat/completions"); model.setText("gpt-4o-mini"); }
            else { endpoint.setText("http://localhost:11434/v1/chat/completions"); model.setText("llama3.2"); }
        });
        save.addActionListener(e -> {
            char[] secret = key.getPassword(), phrase = passphrase.getPassword();
            LlmProvider built = null;
            try {
                settings.offline = offline.isSelected(); settings.sendDetail = sendDetail.isSelected();
                settings.provider = (String) provider.getSelectedItem();
                settings.endpoint = endpoint.getText().trim(); settings.model = model.getText().trim();
                if (!settings.offline) {
                    if (secret.length == 0) secret = credentials.load(settings.provider, phrase.clone());
                    if (secret == null || secret.length == 0) throw new IllegalArgumentException("Enter a provider key or unlock a stored key.");
                    built = settings.buildProvider(secret);
                    if (key.getPassword().length > 0 && phrase.length >= 8) credentials.save(settings.provider, secret, phrase);
                } else if (secret.length > 0 && phrase.length >= 8) {
                    credentials.save(settings.provider, secret, phrase);
                }
                settings.save();
                apply.accept(built, settings.offline ? "Offline" : built.name());
                dialog.dispose();
            } catch (java.security.GeneralSecurityException | IllegalArgumentException | IllegalStateException error) {
                JOptionPane.showMessageDialog(dialog, error.getMessage(), "Settings not applied", JOptionPane.WARNING_MESSAGE);
            } finally {
                if (secret != null) Arrays.fill(secret, '\0');
                if (phrase != null) Arrays.fill(phrase, '\0');
                key.setText(""); passphrase.setText("");
            }
        });
        dialog.pack(); dialog.setLocationRelativeTo(owner); dialog.setVisible(true);
    }
}
