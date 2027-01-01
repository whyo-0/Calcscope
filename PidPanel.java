import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.util.function.Supplier;
import javax.swing.JButton;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.JTextArea;
import javax.swing.JTextField;
import javax.swing.SwingUtilities;

/** Interactive PID step-response lab backed by the deterministic two-lag simulator. */
public final class PidPanel extends JPanel {
    @FunctionalInterface public interface AiAction {
        void ask(String data, String question, Supplier<String> fallback, JTextArea target);
    }
    private final JTextField kp = new JTextField("2"), ki = new JTextField("1"), kd = new JTextField("0");
    private final JTextField setpoint = new JTextField("1"), duration = new JTextField("12");
    private final JLabel status = new JLabel(" ");
    private final JTextArea explanation = new JTextArea(4, 50);
    private final ResponsePlot plot = new ResponsePlot();
    private final AiAction askAi;
    private PidSimulator.Result result;

    public PidPanel(AiAction askAi) {
        super(new BorderLayout(8, 8)); this.askAi = askAi;
        JPanel controls = new JPanel();
        for (Object[] field : new Object[][] { { "Kp", kp }, { "Ki", ki }, { "Kd", kd }, { "Setpoint", setpoint }, { "Duration (s)", duration } }) {
            controls.add(new JLabel((String) field[0])); controls.add((JTextField) field[1]);
        }
        JButton run = new JButton("RUN PID"), tune = new JButton("AUTO-TUNE"), explain = new JButton("ASK ABOUT RESPONSE");
        controls.add(run); controls.add(tune); controls.add(explain);
        status.setForeground(new Color(170, 235, 195));
        explanation.setEditable(false); explanation.setLineWrap(true); explanation.setWrapStyleWord(true);
        JPanel footer = new JPanel(new BorderLayout()); footer.add(status, BorderLayout.NORTH); footer.add(explanation, BorderLayout.CENTER);
        add(controls, BorderLayout.NORTH); add(plot, BorderLayout.CENTER); add(footer, BorderLayout.SOUTH);
        run.addActionListener(e -> simulate(null));
        tune.addActionListener(e -> {
            try {
                double[] gains = PidSimulator.autoTune(read(setpoint), read(duration), 0.01);
                kp.setText(Double.toString(gains[0])); ki.setText(Double.toString(gains[1])); kd.setText(Double.toString(gains[2]));
                simulate(null);
            } catch (IllegalArgumentException error) { status.setText("Input error: " + error.getMessage()); }
        });
        explain.addActionListener(e -> { if (result != null) askAi.ask(SnapshotBuilder.forPid(result), "Explain the measured PID response and stability.", () -> result.describe(), explanation); });
        run.doClick();
    }

    private double read(JTextField field) {
        try {
            double value = Double.parseDouble(field.getText().trim());
            if (!Double.isFinite(value)) throw new NumberFormatException();
            return value;
        } catch (NumberFormatException e) { throw new IllegalArgumentException("All PID values must be finite numbers."); }
    }
    private void simulate(double[] gains) {
        try {
            double p = gains == null ? read(kp) : gains[0], i = gains == null ? read(ki) : gains[1], d = gains == null ? read(kd) : gains[2];
            result = PidSimulator.run(p, i, d, read(setpoint), read(duration), 0.01);
            plot.setResult(result); status.setText(result.describe()); explanation.setText("Two cascaded first-order lags with unity DC gain; results are numerical model outputs, not a hardware-identified plant.");
        } catch (IllegalArgumentException e) { status.setText("Input error: " + e.getMessage()); }
    }

    private static final class ResponsePlot extends JPanel {
        private PidSimulator.Result result;
        ResponsePlot() { setPreferredSize(new Dimension(720, 390)); setBackground(new Color(13, 17, 23)); }
        void setResult(PidSimulator.Result result) { this.result = result; repaint(); }
        @Override protected void paintComponent(Graphics graphics) {
            super.paintComponent(graphics);
            if (result == null || result.output.length == 0) return;
            Graphics2D g = (Graphics2D) graphics.create();
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            int left = 55, top = 25, width = getWidth() - 75, height = getHeight() - 55;
            double maxTime = result.time[result.time.length - 1], minValue = Math.min(0, result.output[0]), maxValue = Math.max(1, result.output[0]);
            for (double value : result.output) { minValue = Math.min(minValue, value); maxValue = Math.max(maxValue, value); }
            if (maxValue <= minValue) maxValue = minValue + 1;
            g.setColor(new Color(48, 54, 61)); g.drawRect(left, top, width, height);
            g.setColor(new Color(139, 148, 158)); g.drawString("time (s)", left + width / 2, getHeight() - 8);
            g.setColor(new Color(57, 197, 255)); int px = left, py = top + height;
            for (int i = 0; i < result.output.length; i++) {
                int x = left + (int) Math.round(width * result.time[i] / maxTime);
                int y = top + height - (int) Math.round(height * (result.output[i] - minValue) / (maxValue - minValue));
                if (i > 0) g.drawLine(px, py, x, y);
                px = x; py = y;
            }
            g.dispose();
        }
    }
}
