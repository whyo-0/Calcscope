/** Bounded parallel-form PID controller with derivative-on-measurement and conditional anti-windup. */
public final class PidController {
    private final double kp, ki, kd, minimum, maximum;
    private double integral, previousMeasurement;
    private boolean initialized;

    public PidController(double kp, double ki, double kd, double minimum, double maximum) {
        if (!Double.isFinite(kp) || !Double.isFinite(ki) || !Double.isFinite(kd)
                || !Double.isFinite(minimum) || !Double.isFinite(maximum) || minimum >= maximum)
            throw new IllegalArgumentException("PID gains and actuator limits must be finite and ordered.");
        this.kp = kp; this.ki = ki; this.kd = kd; this.minimum = minimum; this.maximum = maximum;
    }

    public double update(double setpoint, double measurement, double dt) {
        if (!Double.isFinite(setpoint) || !Double.isFinite(measurement) || !Double.isFinite(dt) || dt <= 0)
            throw new IllegalArgumentException("PID inputs must be finite and the time step positive.");
        double error = setpoint - measurement;
        double derivative = initialized ? (measurement - previousMeasurement) / dt : 0;
        double candidateIntegral = integral + error * dt;
        double unconstrained = kp * error + ki * candidateIntegral - kd * derivative;
        double output = clamp(unconstrained);
        if (unconstrained == output || (unconstrained > maximum && error < 0)
                || (unconstrained < minimum && error > 0)) integral = candidateIntegral;
        previousMeasurement = measurement;
        initialized = true;
        return clamp(kp * error + ki * integral - kd * derivative);
    }

    public void reset() { integral = 0; previousMeasurement = 0; initialized = false; }
    private double clamp(double value) { return Math.max(minimum, Math.min(maximum, value)); }
}
