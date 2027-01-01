import java.util.ArrayList;

/** Holds everything the scope is showing: the signal, settings, sample arrays and analysis. */
public class ScopeModel {
    public static final int N = 1000;
    public Signal signal;
    public double tdiv = 0.005, cursorA = 0.25, cursorB = 0.6;   // cursors are fractions of the screen width
    public boolean smooth = false, cursorsOn = true, tangentOn = true, areaOn = true, measureOn = true;
    public int window = 15;
    public boolean[] show = { true, true, true };
    public double[] f = new double[N], d = new double[N], in = new double[N];
    public ArrayList<double[]> critical = new ArrayList<>();
    public ArrayList<double[]> inflections = new ArrayList<>();
    public final TriggerSettings trigger = new TriggerSettings();
    public double t0;
    public boolean triggered;
    public boolean tooNoisy = false;

    public ScopeModel(Signal s) { signal = s; autoset(); }

    public double span() { return 10 * tdiv; }            // 10 horizontal divisions
    public double dt() { return span() / (N - 1); }
    public double at(double[] y, double frac) { return CalculusEngine.interpolate(y, frac * (N - 1)); }

    public void autoset() {
        tdiv = CalculusEngine.snap125(signal.suggestedSpan() / 10);
        recompute();
    }

    public void recompute() {
        double dt = dt();
        double initial = signal.valueAt(0), next = signal.valueAt(dt);
        double levelTolerance = 1e-12 * Math.max(1, Math.abs(trigger.level));
        boolean startsAtTrigger = Double.isFinite(initial) && Double.isFinite(next)
                && Math.abs(initial - trigger.level) <= levelTolerance
                && (trigger.rising ? next > trigger.level : next < trigger.level);
        double candidate = startsAtTrigger ? 0 : CalculusEngine.findTrigger(signal::valueAt, 0, span(), N,
                trigger.level, trigger.rising, trigger.hysteresis);
        if (Double.isFinite(candidate)) { t0 = candidate; triggered = true; }
        else if (trigger.mode == TriggerSettings.Mode.AUTO) { t0 = 0; triggered = false; }
        else triggered = false;
        for (int i = 0; i < N; i++) f[i] = signal.valueAt(t0 + i * dt);
        if (smooth) f = CalculusEngine.smooth(f, window);
        d = CalculusEngine.derivative(f, dt);
        in = CalculusEngine.cumulativeIntegral(f, dt);
        double[] second = CalculusEngine.derivative(d, dt);
        critical = CalculusEngine.findCriticalPoints(d, dt);
        inflections = CalculusEngine.findCriticalPoints(second, dt);
        tooNoisy = (critical == null);
        if (tooNoisy) critical = new ArrayList<>();
        if (inflections == null) inflections = new ArrayList<>();
    }
}
