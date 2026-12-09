import javax.swing.*;
import javax.swing.border.*;
import java.awt.*;
import java.util.ArrayList;
import java.util.function.Supplier;

/** CalcScope: an oscilloscope that shows a signal, its derivative and its integral. */
public class CalcScope {
    static final double[] AMPS = Knob.sequence(-1, 1), RATES = Knob.sequence(0, 3), TDIVS = Knob.sequence(-5, 0);
    static final int[] WINDOWS = { 3, 5, 9, 15, 25, 41 };
    static final Color BG = new Color(24, 26, 28), AMBER = new Color(255, 176, 0);

    /** One softkey: a changing label and an action. */
    static class SoftKey {
        Supplier<String> label; Runnable action;
        SoftKey(Supplier<String> l, Runnable a) { label = l; action = a; }
    }
    /** A menu page is a title plus up to five softkeys. */
    static class MenuPage {
        String title; ArrayList<SoftKey> keys = new ArrayList<>();
        MenuPage(String t) { title = t; }
        MenuPage add(Supplier<String> l, Runnable a) { keys.add(new SoftKey(l, a)); return this; }
    }
    /** Flat custom-painted front-panel button. */
    public static class PanelButton extends JButton {
        private final Color accent;
        PanelButton(String text, Color accent) {
            super(text); this.accent = accent;
            setContentAreaFilled(false); setBorderPainted(false); setFocusPainted(false);
            setPreferredSize(new Dimension(100, 34));
        }
        @Override protected void paintComponent(Graphics g0) {
            Graphics2D g = (Graphics2D) g0.create();
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            g.setColor(getModel().isPressed() ? new Color(24, 26, 28) : new Color(54, 58, 62));
            g.fillRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 10, 10);
            g.setColor(accent); g.drawRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 10, 10);
            g.fillRect(8, getHeight() - 5, getWidth() - 16, 2);
            g.setFont(new Font(Font.MONOSPACED, Font.BOLD, 12));
            FontMetrics fm = g.getFontMetrics();
            g.setColor(Color.WHITE);
            g.drawString(getText(), (getWidth() - fm.stringWidth(getText())) / 2, (getHeight() + fm.getAscent()) / 2 - 3);
            g.dispose();
        }
    }

    private final Signal[] lib = Signal.library();
    private int sigIdx = 0, page = 0;
    private final ScopeModel model = new ScopeModel(lib[0]);
    private final ScopePanel panel = new ScopePanel(model);
    private final ArrayList<MenuPage> pages = new ArrayList<>();
    private final PanelButton[] soft = new PanelButton[5];
    private final JTextArea explain = new JTextArea(6, 60);
    private final JLabel pageTitle = new JLabel(" ");
    private Knob ampKnob, rateKnob, timeKnob;
    private final PanelButton runBtn = new PanelButton("RUN SWEEP", new Color(80, 220, 120));
    private final javax.swing.Timer sweep, frame;
    private final AppSettings settings = new AppSettings(CredentialStore.defaultDir());
    private final CredentialStore credentials = new CredentialStore(CredentialStore.defaultDir());
    private final RateLimiter limiter = new RateLimiter(8, 60_000);
    private LlmService service = new LlmService(null, limiter);
    private final JTextField question = new JTextField();
    private final JLabel aiStatus = new JLabel("OFFLINE");
    private boolean showingAi = false, dirtyData = false;
    private PidPanel pidPanel;
    private JFrame window;

    public CalcScope() {
        buildPages();
        frame = new javax.swing.Timer(16, e -> { if (dirtyData) { dirtyData = false; model.recompute(); } refresh(); });
        frame.setRepeats(false);
        applyStoredProvider();
        sweep = new javax.swing.Timer(30, e -> {
            model.cursorA += 0.004;
            if (model.cursorA > 1) model.cursorA = 0;
            refresh();
        });
        ampKnob = new Knob("AMPL", AMPS, lib[0].getAmp(), COLORS(0), v -> CalculusEngine.eng(v, "V"));
        rateKnob = new Knob(lib[0].rateName(), RATES, lib[0].getRate(), COLORS(1),
                this::rateText);
        timeKnob = new Knob("T/DIV", TDIVS, model.tdiv, AMBER, v -> CalculusEngine.eng(v, "s"));
        ampKnob.setListener(v -> { model.signal.setAmp(v); dirty(); });
        rateKnob.setListener(v -> { model.signal.setRate(v); model.autoset(); timeKnob.setNearest(model.tdiv); requestRefresh(); });
        timeKnob.setListener(v -> { model.tdiv = v; dirty(); });
        panel.setOnChange(this::requestRefresh);

        JFrame f = new JFrame("CalcScope: Calculus Oscilloscope");
        f.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        window = f;
        JPanel root = new JPanel(new BorderLayout(10, 10));
        root.setBackground(BG); root.setBorder(new EmptyBorder(10, 10, 10, 10));

        JPanel left = new JPanel(new BorderLayout(0, 8)); left.setOpaque(false);
        left.add(panel, BorderLayout.CENTER);
        JPanel keys = new JPanel(new GridLayout(1, 5, 8, 0)); keys.setOpaque(false);
        for (int i = 0; i < 5; i++) {
            final int k = i;
            soft[i] = new PanelButton("", Color.LIGHT_GRAY);
            soft[i].addActionListener(e -> {
                MenuPage p = pages.get(page);
                if (k < p.keys.size()) p.keys.get(k).action.run();
                refresh();
            });
            keys.add(soft[i]);
        }
        left.add(keys, BorderLayout.SOUTH);
        root.add(left, BorderLayout.CENTER);

        JPanel front = new JPanel(); front.setOpaque(false);
        front.setLayout(new BoxLayout(front, BoxLayout.Y_AXIS));
        JLabel brand = new JLabel("CALCSCOPE");
        brand.setFont(new Font(Font.MONOSPACED, Font.BOLD, 24)); brand.setForeground(AMBER);
        JLabel sub = new JLabel("f  \u2192  f'  \u2192  \u222bf   |   Series 1");
        sub.setFont(new Font(Font.MONOSPACED, Font.PLAIN, 11)); sub.setForeground(Color.GRAY);
        pageTitle.setFont(new Font(Font.MONOSPACED, Font.BOLD, 12)); pageTitle.setForeground(new Color(80, 220, 120));
        JPanel knobs = new JPanel(new GridLayout(1, 3, 2, 0)); knobs.setOpaque(false);
        knobs.add(ampKnob); knobs.add(rateKnob); knobs.add(timeKnob);
        JPanel menu = new JPanel(new GridLayout(4, 2, 6, 6)); menu.setOpaque(false);
        String[] names = { "SOURCE", "CHANNELS", "CURSORS", "TRIGGER" };
        for (int i = 0; i < 4; i++) {
            final int pg = i;
            PanelButton b = new PanelButton(names[i], AMBER);
            b.addActionListener(e -> { page = pg; refresh(); });
            menu.add(b);
        }
        PanelButton auto = new PanelButton("AUTOSET", new Color(80, 160, 255));
        auto.addActionListener(e -> autoset());
        runBtn.addActionListener(e -> toggleSweep());
        PanelButton help = new PanelButton("RESET A/B", Color.LIGHT_GRAY);
        help.addActionListener(e -> { model.cursorA = 0.25; model.cursorB = 0.6; refresh(); });
        PanelButton settingsBtn = new PanelButton("SETTINGS", new Color(255, 100, 100));
        settingsBtn.setToolTipText("AI provider, API key, connection status and privacy");
        settingsBtn.addActionListener(e -> openSettings());
        menu.add(auto); menu.add(runBtn); menu.add(help); menu.add(settingsBtn);
        JLabel tip = new JLabel("<html><span style='color:#999'>Left-drag on screen: cursor A<br>Right-drag / Shift-drag: cursor B<br>Knobs: drag up/down or scroll</span></html>");
        tip.setFont(new Font(Font.MONOSPACED, Font.PLAIN, 11));
        for (JComponent c : new JComponent[] { brand, sub, pageTitle, knobs, menu, tip }) c.setAlignmentX(Component.LEFT_ALIGNMENT);
        front.add(brand); front.add(sub); front.add(Box.createVerticalStrut(14));
        front.add(sectionLabel("KNOBS")); front.add(knobs); front.add(Box.createVerticalStrut(10));
        front.add(sectionLabel("MENUS")); front.add(menu); front.add(Box.createVerticalStrut(12));
        front.add(sectionLabel("ACTIVE MENU")); front.add(pageTitle); front.add(Box.createVerticalStrut(12)); front.add(tip);
        front.add(Box.createVerticalGlue());
        root.add(front, BorderLayout.EAST);

        explain.setEditable(false); explain.setLineWrap(true); explain.setWrapStyleWord(true);
        explain.setBackground(new Color(8, 18, 14)); explain.setForeground(new Color(170, 235, 195));
        explain.setFont(new Font(Font.MONOSPACED, Font.PLAIN, 13));
        explain.setBorder(new EmptyBorder(6, 8, 6, 8));
        JScrollPane sp = new JScrollPane(explain);
        sp.setBorder(BorderFactory.createTitledBorder(new LineBorder(new Color(70, 90, 80)), "EXPLAIN",
                TitledBorder.LEFT, TitledBorder.TOP, new Font(Font.MONOSPACED, Font.BOLD, 11), AMBER));
        sp.setOpaque(false); sp.getViewport().setOpaque(false);
        root.add(buildExplainPanel(sp), BorderLayout.SOUTH);

        pidPanel = new PidPanel(this::askAi);
        JTabbedPane tabs = new JTabbedPane();
        tabs.addTab("SCOPE", root); tabs.addTab("PID", pidPanel);
        f.setContentPane(tabs); f.pack(); f.setLocationRelativeTo(null);
        refresh();
        f.setVisible(true);
    }

    private static Color COLORS(int i) { return ScopePanel.COL[i]; }
    private JLabel sectionLabel(String s) {
        JLabel l = new JLabel(s); l.setFont(new Font(Font.MONOSPACED, Font.BOLD, 11));
        l.setForeground(new Color(120, 125, 120)); l.setAlignmentX(Component.LEFT_ALIGNMENT); return l;
    }
    private static String onOff(String name, boolean on) { return name + (on ? ": ON" : ": OFF"); }

    private void pick(int i) {
        sigIdx = (i + lib.length) % lib.length;
        model.signal = lib[sigIdx];
        ampKnob.setNearest(model.signal.getAmp());
        rateKnob.setNearest(model.signal.getRate()); rateKnob.setLabel(model.signal.rateName());
        autoset();
    }
    private void autoset() { model.autoset(); timeKnob.setNearest(model.tdiv); refresh(); }
    private void toggleSweep() {
        if (sweep.isRunning()) { sweep.stop(); runBtn.setText("RUN SWEEP"); }
        else { sweep.start(); runBtn.setText("STOP SWEEP"); }
    }

    private void buildPages() {
        pages.add(new MenuPage("SOURCE")
            .add(() -> "\u25c0 Prev", () -> pick(sigIdx - 1))
            .add(() -> lib[sigIdx].getName(), () -> { })
            .add(() -> "Next \u25b6", () -> pick(sigIdx + 1))
            .add(() -> "Autoset", this::autoset)
            .add(() -> "Poly...", this::editPolynomial));
        pages.add(new MenuPage("CHANNELS")
            .add(() -> onOff("f(t)", model.show[0]), () -> model.show[0] = !model.show[0])
            .add(() -> onOff("f'(t)", model.show[1]), () -> model.show[1] = !model.show[1])
            .add(() -> onOff("\u222bf dt", model.show[2]), () -> model.show[2] = !model.show[2])
            .add(() -> onOff("Smooth", model.smooth), () -> { model.smooth = !model.smooth; model.recompute(); })
            .add(() -> "Window: " + model.window, () -> {
                int i = 0;
                while (i < WINDOWS.length - 1 && WINDOWS[i] != model.window) i++;
                model.window = WINDOWS[(i + 1) % WINDOWS.length];
                model.recompute();
            }));
        pages.add(new MenuPage("CURSORS")
            .add(() -> onOff("Cursors", model.cursorsOn), () -> model.cursorsOn = !model.cursorsOn)
            .add(() -> onOff("Tangent", model.tangentOn), () -> model.tangentOn = !model.tangentOn)
            .add(() -> onOff("Area", model.areaOn), () -> model.areaOn = !model.areaOn)
            .add(() -> onOff("Measure", model.measureOn), () -> model.measureOn = !model.measureOn)
            .add(() -> sweep.isRunning() ? "Stop sweep" : "Run sweep", this::toggleSweep));
        pages.add(new MenuPage("TRIGGER")
            .add(() -> "Mode: " + model.trigger.mode, () -> { model.trigger.nextMode(); model.recompute(); })
            .add(() -> "Slope: " + (model.trigger.rising ? "RISING" : "FALLING"), () -> { model.trigger.rising = !model.trigger.rising; model.recompute(); })
            .add(() -> "Level \u2212", () -> { model.trigger.level -= levelStep(); model.recompute(); })
            .add(() -> "Level + (" + CalculusEngine.eng(model.trigger.level, "V") + ")", () -> { model.trigger.level += levelStep(); model.recompute(); })
            .add(() -> "Level = 0", () -> { model.trigger.level = 0; model.recompute(); }));
    }

    private void refresh() {
        MenuPage p = pages.get(page);
        pageTitle.setText(p.title);
        pageTitle.setForeground(new Color(80, 220, 120));
        for (int i = 0; i < 5; i++) {
            soft[i].setText(i < p.keys.size() ? p.keys.get(i).label.get() : "");
            soft[i].setVisible(i < p.keys.size());
        }
        if (!showingAi) {
            String text = ExplanationBuilder.explain(model);
            if (!text.equals(explain.getText())) { explain.setText(text); explain.setCaretPosition(0); }
        }
        panel.repaint();
    }

    private void dirty() { dirtyData = true; requestRefresh(); }
    private void requestRefresh() { if (!frame.isRunning()) frame.start(); }     // coalesces bursts into one frame
    private double levelStep() { return Math.max(0.01, model.signal.getAmp() / 10); }
    private String rateText(double v) {
        switch (model.signal.rateUnit()) {
            case "Hz": return CalculusEngine.eng(v, "Hz");
            case "ms": return CalculusEngine.eng(v * 1e-3, "s");
            default: return CalculusEngine.eng(v, "x");
        }
    }

    private JPanel buildExplainPanel(JScrollPane sp) {
        JPanel p = new JPanel(new BorderLayout(0, 6)); p.setOpaque(false);
        PanelButton explainBtn = new PanelButton("EXPLAIN", AMBER), askBtn = new PanelButton("ASK", new Color(80, 160, 255)), localBtn = new PanelButton("LOCAL", Color.LIGHT_GRAY);
        explainBtn.setToolTipText("AI explains the current display using the app's own computed numbers");
        askBtn.setToolTipText("Ask the AI a question about the current display");
        localBtn.setToolTipText("Show the built-in offline explanation");
        question.setToolTipText("Example: why does the derivative cross zero at the peaks?");
        aiStatus.setFont(new Font(Font.MONOSPACED, Font.BOLD, 11)); aiStatus.setForeground(new Color(80, 220, 120));
        JPanel left = new JPanel(new GridLayout(1, 2, 6, 0)); left.setOpaque(false); left.add(explainBtn); left.add(askBtn);
        JPanel right = new JPanel(new FlowLayout(FlowLayout.RIGHT, 6, 0)); right.setOpaque(false); right.add(localBtn); right.add(aiStatus);
        JPanel bar = new JPanel(new BorderLayout(8, 0)); bar.setOpaque(false);
        bar.add(left, BorderLayout.WEST); bar.add(question, BorderLayout.CENTER); bar.add(right, BorderLayout.EAST);
        explainBtn.addActionListener(e -> askScope("Explain what the display shows and why, step by step."));
        askBtn.addActionListener(e -> askScope(question.getText()));
        question.addActionListener(e -> askScope(question.getText()));
        localBtn.addActionListener(e -> { showingAi = false; refresh(); });
        p.add(bar, BorderLayout.NORTH); p.add(sp, BorderLayout.CENTER);
        return p;
    }

    private void askScope(String q) {
        try {
            String clean = InputValidator.sanitizeQuestion(q);
            showingAi = true;
            askAi(SnapshotBuilder.forScope(model, settings.sendDetail), clean, () -> ExplanationBuilder.explain(model), explain);
        } catch (IllegalArgumentException e) { aiStatus.setText("\u26a0 " + e.getMessage()); }
    }

    /** Snapshot and fallback are built on the UI thread; the request itself runs on the service's worker thread. */
    private void askAi(String data, String q, Supplier<String> fallback, JTextArea target) {
        String local = fallback.get();
        aiStatus.setText("\u25cc THINKING...");
        if (service.isOnline()) target.setText("Asking the AI about the numbers on screen...");
        service.submit(data, q, () -> local, r -> SwingUtilities.invokeLater(() -> {
            target.setText(r.text()); target.setCaretPosition(0);
            aiStatus.setText((r.fromLlm() ? "\u25cf " : "\u25cb ") + r.note());
        }));
    }

    private void applyStoredProvider() {
        if (settings.offline) return;
        String env = System.getenv("CALCSCOPE_API_KEY");
        if (env == null || env.isBlank()) { aiStatus.setText("LOCKED: open SETTINGS to unlock your key"); return; }
        try { service = new LlmService(settings.buildProvider(env.toCharArray()), limiter); aiStatus.setText("\u25cf " + settings.provider); }
        catch (IllegalArgumentException e) { aiStatus.setText("\u26a0 " + e.getMessage()); }
    }

    private void openSettings() {
        SettingsDialog.show(window, settings, credentials, (provider, msg) -> {
            service.shutdown(); service = new LlmService(provider, limiter); aiStatus.setText(msg);
        });
    }

    private void editPolynomial() {
        String in = JOptionPane.showInputDialog(window, "Coefficients c0 c1 c2 ...  for  c0 + c1\u00b7u + c2\u00b7u\u00b2 + ...\n(u runs from -1 to 1 across 100 ms; up to 8 numbers)", "0 -1 0 1");
        if (in == null) return;
        try {
            ((PolynomialSignal) lib[lib.length - 1]).setCoefficients(InputValidator.parseCoefficients(in));
            pick(lib.length - 1);
        } catch (IllegalArgumentException e) { JOptionPane.showMessageDialog(window, e.getMessage(), "Invalid input", JOptionPane.WARNING_MESSAGE); }
    }

    public static void main(String[] args) {
        SwingUtilities.invokeLater(CalcScope::new);
    }
}
