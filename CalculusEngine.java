import java.util.ArrayList;
import java.util.function.DoubleUnaryOperator;

/** All the numerical calculus, written from scratch. Works on plain arrays, with no graphics code. */
public class CalculusEngine {

    /** Central difference in the interior; forward/backward difference at the ends. */
    public static double[] derivative(double[] y, double dt) {
        int n = y.length;
        double[] d = new double[n];
        d[0] = (y[1] - y[0]) / dt;
        d[n - 1] = (y[n - 1] - y[n - 2]) / dt;
        for (int i = 1; i < n - 1; i++)
            d[i] = (y[i + 1] - y[i - 1]) / (2 * dt);
        return d;
    }

    /** Cumulative trapezoid rule: result[i] = integral of y from 0 to t[i]. */
    public static double[] cumulativeIntegral(double[] y, double dt) {
        double[] total = new double[y.length];
        for (int i = 1; i < y.length; i++)
            total[i] = total[i - 1] + 0.5 * (y[i] + y[i - 1]) * dt;
        return total;
    }

    /** Centered moving average with the window shrinking at the edges. */
    public static double[] smooth(double[] y, int window) {
        int half = window / 2;
        double[] out = new double[y.length];
        for (int i = 0; i < y.length; i++) {
            int lo = Math.max(0, i - half), hi = Math.min(y.length - 1, i + half);
            double sum = 0;
            for (int k = lo; k <= hi; k++) sum += y[k];
            out[i] = sum / (hi - lo + 1);
        }
        return out;
    }

    /** Linear interpolation at a fractional index. */
    public static double interpolate(double[] y, double idx) {
        idx = Math.max(0, Math.min(y.length - 1.0001, idx));
        int i = (int) idx;
        double frac = idx - i;
        return y[i] * (1 - frac) + y[i + 1] * frac;
    }

    /** Bisection: halve [lo, hi] (fractional indices) until the sign change of y is pinned down. */
    public static double bisect(double[] y, double lo, double hi) {
        double sLo = Math.signum(interpolate(y, lo));
        for (int iter = 0; iter < 40; iter++) {
            double mid = (lo + hi) / 2;
            if (Math.signum(interpolate(y, mid)) == sLo) lo = mid; else hi = mid;
        }
        return (lo + hi) / 2;
    }

    /**
     * First-derivative test. Finds where f' changes sign and refines each location by bisection.
     * Each result is {time, +1 for maximum / -1 for minimum}. Returns null if there are so many
     * sign changes that the signal is clearly noise.
     */
    public static ArrayList<double[]> findCriticalPoints(double[] d, double dt) {
        ArrayList<double[]> found = new ArrayList<>();
        for (int i = 0; i < d.length - 1; i++) {
            boolean max = d[i] > 0 && d[i + 1] < 0;
            boolean min = d[i] < 0 && d[i + 1] > 0;
            if (max || min) {
                double idx = bisect(d, i, i + 1);
                found.add(new double[] { idx * dt, max ? 1 : -1 });
            }
        }
        return found.size() > 40 ? null : found;
    }

    /** Find the first hysteretic crossing in a sampled time range and refine it by bisection. */
    public static double findTrigger(DoubleUnaryOperator signal, double start, double span, int samples,
                                     double level, boolean rising, double hysteresis) {
        if (signal == null || !Double.isFinite(start) || !Double.isFinite(span) || span <= 0
                || samples < 2 || !Double.isFinite(level) || !Double.isFinite(hysteresis) || hysteresis < 0)
            throw new IllegalArgumentException("Trigger range, level and hysteresis must be finite and valid.");
        double dt = span / (samples - 1), previousTime = start, previous = signal.applyAsDouble(previousTime);
        if (!Double.isFinite(previous)) return Double.NaN;
        double initialThreshold = rising ? level - hysteresis : level + hysteresis;
        boolean armed = rising ? previous < initialThreshold : previous > initialThreshold;
        for (int i = 1; i < samples; i++) {
            double time = start + i * dt, value = signal.applyAsDouble(time);
            if (!Double.isFinite(value)) return Double.NaN;
            double lower = level - hysteresis, upper = level + hysteresis;
            double tolerance = 1e-12 * Math.max(1, Math.max(Math.abs(level), Math.max(Math.abs(previous), Math.abs(value))));
            boolean crossed = rising
                    ? armed && previous <= level + tolerance && value >= level - tolerance
                    : armed && previous >= level - tolerance && value <= level + tolerance;
            if (crossed) {
                double lo = previousTime, hi = time;
                for (int iteration = 0; iteration < 48; iteration++) {
                    double mid = (lo + hi) / 2, delta = signal.applyAsDouble(mid) - level;
                    if (!Double.isFinite(delta)) return Double.NaN;
                    if ((delta < 0) == rising) lo = mid; else hi = mid;
                }
                return (lo + hi) / 2;
            }
            if (rising && value < lower - tolerance) armed = true;
            else if (!rising && value > upper + tolerance) armed = true;
            previousTime = time; previous = value;
        }
        return Double.NaN;
    }

    public static double rms(double[] y) {
        double sum = 0;
        for (double v : y) sum += v * v;
        return Math.sqrt(sum / y.length);
    }
    public static double max(double[] y) { double m = y[0]; for (double v : y) m = Math.max(m, v); return m; }
    public static double min(double[] y) { double m = y[0]; for (double v : y) m = Math.min(m, v); return m; }

    /** Round up to the next 1-2-5 value, the way a real scope picks its scales. */
    public static double snap125(double x) {
        if (!(x > 0)) return 1;
        double e = Math.pow(10, Math.floor(Math.log10(x)));
        double m = x / e;
        double[] steps = { 1, 2, 5, 10 };
        for (double s : steps) if (m <= s * 1.0001) return s * e;
        return 10 * e;
    }

    /** Engineering notation: 0.0024 -> "2.4 mV". */
    public static String eng(double v, String unit) {
        if (v == 0 || Double.isNaN(v) || Double.isInfinite(v)) return "0 " + unit;
        double a = Math.abs(v), s = 1;
        String p = "";
        if (a >= 1e6) { p = "M"; s = 1e-6; }
        else if (a >= 1e3) { p = "k"; s = 1e-3; }
        else if (a >= 1) { }
        else if (a >= 1e-3) { p = "m"; s = 1e3; }
        else if (a >= 1e-6) { p = "\u00b5"; s = 1e6; }
        else { p = "n"; s = 1e9; }
        java.math.BigDecimal bd = new java.math.BigDecimal(v * s).round(new java.math.MathContext(3));
        return bd.stripTrailingZeros().toPlainString() + " " + p + unit;
    }
}
