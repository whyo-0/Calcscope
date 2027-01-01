import java.util.Arrays;

/** Closed-loop simulation of a unit-gain, two-lag plant using a bounded PID controller. */
public final class PidSimulator {
    private static final double TAU_1 = 1.0, TAU_2 = 0.4;
    private PidSimulator() { }

    public static final class Result {
        public final double[] time, output, control;
        public final double steadyError, overshootPct, riseTime, settlingTime;
        public final boolean unstable;
        Result(double[] time, double[] output, double[] control, double steadyError,
               double overshootPct, double riseTime, double settlingTime, boolean unstable) {
            this.time = time; this.output = output; this.control = control; this.steadyError = steadyError;
            this.overshootPct = overshootPct; this.riseTime = riseTime; this.settlingTime = settlingTime; this.unstable = unstable;
        }
        public String describe() {
            return String.format("steady error %.4g · overshoot %.3g%% · rise %.4g s · settling %.4g s · %s",
                    steadyError, overshootPct, riseTime, settlingTime, unstable ? "unstable" : "stable");
        }
    }

    public static Result run(double kp, double ki, double kd, double setpoint, double duration, double dt) {
        if (!Double.isFinite(kp) || !Double.isFinite(ki) || !Double.isFinite(kd) || !Double.isFinite(setpoint)
                || !Double.isFinite(duration) || !Double.isFinite(dt) || duration <= 0 || dt <= 0
                || duration / dt > 1_000_000)
            throw new IllegalArgumentException("PID gains, setpoint and duration must be finite; duration and dt must be positive.");
        int count = (int) Math.ceil(duration / dt) + 1;
        double[] time = new double[count], output = new double[count], control = new double[count];
        PidController controller = new PidController(kp, ki, kd, -1e6, 1e6);
        double firstLag = 0, measured = 0;
        boolean unstable = !isStable(kp, ki, kd);
        double step = duration / (count - 1);
        for (int i = 0; i < count; i++) {
            time[i] = i * step;
            control[i] = controller.update(setpoint, measured, step);
            double lagRate = (control[i] - firstLag) / TAU_1;
            firstLag += step * lagRate;
            double outputRate = (firstLag - measured) / TAU_2;
            measured += step * outputRate;
            if (!Double.isFinite(measured) || Math.abs(measured) > 1e12) {
                unstable = true;
                output[i] = measured;
                for (int j = i + 1; j < count; j++) { time[j] = j * step; output[j] = measured; control[j] = control[i]; }
                break;
            }
            output[i] = measured;
        }
        double peak = Arrays.stream(output).filter(Double::isFinite).max().orElse(0);
        double overshoot = Math.abs(setpoint) < 1e-12 ? 0 : Math.max(0, (peak - setpoint) / Math.abs(setpoint) * 100);
        double riseStart = Double.NaN, riseEnd = Double.NaN;
        double tolerance = Math.max(1e-9, Math.abs(setpoint) * 0.02);
        int lastOutside = -1;
        double steadySum = 0; int steadyCount = Math.max(1, count / 10);
        for (int i = 0; i < count; i++) {
            if (Double.isNaN(riseStart) && output[i] >= setpoint * 0.1) riseStart = time[i];
            if (Double.isNaN(riseEnd) && output[i] >= setpoint * 0.9) riseEnd = time[i];
            if (Math.abs(setpoint - output[i]) > tolerance) lastOutside = i;
            if (i >= count - steadyCount) steadySum += setpoint - output[i];
        }
        double settling = lastOutside < count - 1 ? time[lastOutside + 1] : Double.NaN;
        double rise = Double.isNaN(riseStart) || Double.isNaN(riseEnd) ? Double.NaN : riseEnd - riseStart;
        return new Result(time, output, control, steadySum / steadyCount, overshoot, rise, settling, unstable);
    }

    private static boolean isStable(double kp, double ki, double kd) {
        if (kp <= -1 || ki < 0 || kd < 0) return false;
        if (ki == 0) return TAU_1 + TAU_2 + kd > 0;
        return (TAU_1 + TAU_2 + kd) * (1 + kp) > TAU_1 * TAU_2 * ki;
    }

    public static double[] autoTune(double setpoint, double duration, double dt) {
        double[][] candidates = { { 3.0, 2.0, 0.4 }, { 2.0, 2.0, 0.2 }, { 4.0, 1.0, 0.5 }, { 2.5, 1.0, 0.25 } };
        double[] best = candidates[0];
        double bestScore = Double.POSITIVE_INFINITY;
        for (double[] candidate : candidates) {
            Result result = run(candidate[0], candidate[1], candidate[2], setpoint, duration, dt);
            double score = result.unstable || !Double.isFinite(result.settlingTime) ? Double.POSITIVE_INFINITY
                    : result.settlingTime + Math.max(0, result.overshootPct - 10) * 0.1 + Math.abs(result.steadyError) * duration;
            if (score < bestScore) { bestScore = score; best = candidate; }
        }
        if (!Double.isFinite(bestScore)) return new double[] { 1.0, 0.2, 0.3 };
        return best.clone();
    }
}
