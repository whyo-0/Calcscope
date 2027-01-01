/** Serializes only values already calculated by the application into bounded AI context. */
public final class SnapshotBuilder {
    private SnapshotBuilder() { }

    public static String forScope(ScopeModel model, boolean detailed) {
        StringBuilder result = new StringBuilder();
        result.append("signal: ").append(model.signal.getName()).append('\n')
              .append("amplitude_peak_to_peak_V: ").append(CalculusEngine.max(model.f) - CalculusEngine.min(model.f)).append('\n')
              .append("RMS_V: ").append(CalculusEngine.rms(model.f)).append('\n')
              .append("sample_interval_s: ").append(model.dt()).append('\n')
              .append("time_offset_s: ").append(model.t0).append('\n');
        if (detailed) {
            double timeA = model.t0 + model.cursorA * model.span(), timeB = model.t0 + model.cursorB * model.span();
            result.append("cursor A: t=").append(timeA).append(" s, f=").append(model.at(model.f, model.cursorA)).append(" V\n")
                  .append("cursor B: t=").append(timeB).append(" s, f=").append(model.at(model.f, model.cursorB)).append(" V\n")
                  .append("integral A to B: ").append(model.at(model.in, model.cursorB) - model.at(model.in, model.cursorA)).append(" V*s\n");
            for (double[] point : model.critical) if (point[1] > 0) {
                result.append("maximum at t=").append(model.t0 + point[0]).append(" s: ")
                      .append(model.at(model.f, point[0] / model.span())).append(" V\n");
                break;
            }
        }
        return result.toString();
    }

    public static String forPid(PidSimulator.Result result) {
        return "steady_error: " + result.steadyError + "\novershoot_percent: " + result.overshootPct
                + "\nrise_time_s: " + result.riseTime + "\nsettling_time_s: " + result.settlingTime
                + "\nunstable: " + result.unstable;
    }
}
