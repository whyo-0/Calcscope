/** Abstract signal: every waveform the scope can display. Subclasses override valueAt(). */
public abstract class Signal {
    private final String name, rateName, rateUnit;
    protected double amp, rate;

    protected Signal(String name, double amp, double rate, String rateName, String rateUnit) {
        this.name = name; this.amp = amp; this.rate = rate;
        this.rateName = rateName; this.rateUnit = rateUnit;
    }
    public abstract double valueAt(double t);      // volts at time t (seconds)
    public abstract double suggestedSpan();        // seconds worth showing (used by AUTOSET)
    public abstract String describe();             // engineering note for the explain panel

    public String getName() { return name; }
    public String rateName() { return rateName; }
    public String rateUnit() { return rateUnit; }  // "Hz" or "ms" (time constant)
    public double getAmp() { return amp; }
    public double getRate() { return rate; }
    public void setAmp(double a) { amp = a; }
    public void setRate(double r) { rate = r; }
    protected double tau() { return rate * 1e-3; }

    public static Signal[] library() {
        return new Signal[] { new SineSignal(), new RCChargeSignal(), new RCDischargeSignal(),
                              new DampedSignal(), new SquareSignal(), new NoisySignal(), new PolynomialSignal() };
    }
}

class SineSignal extends Signal {
    SineSignal() { super("SINE", 5, 50, "FREQ", "Hz"); }
    public double valueAt(double t) { return amp * Math.sin(2 * Math.PI * rate * t); }
    public double suggestedSpan() { return 4 / rate; }
    public String describe() {
        return "An AC waveform. Its derivative is a cosine, shifted 90 degrees, which is why current through a capacitor "
             + "leads its voltage. The integral is a negative cosine: net accumulated charge swinging around its average.";
    }
}

class RCChargeSignal extends Signal {
    RCChargeSignal() { super("RC CHARGE", 5, 10, "TAU", "ms"); }
    public double valueAt(double t) { return t < 0 ? 0 : amp * (1 - Math.exp(-t / tau())); }
    public double suggestedSpan() { return 5 * tau(); }
    public String describe() {
        return "A capacitor charging through a resistor: v = V(1 - e^(-t/tau)). The slope is steepest at t = 0 and fades "
             + "as the capacitor fills. Since i = C dv/dt, the f' trace is proportional to charging current, and it "
             + "starts at V/tau. After one time constant the voltage reaches 63.2% of its final value.";
    }
}

class RCDischargeSignal extends Signal {
    RCDischargeSignal() { super("RC DISCHARGE", 5, 10, "TAU", "ms"); }
    public double valueAt(double t) { return t < 0 ? amp : amp * Math.exp(-t / tau()); }
    public double suggestedSpan() { return 5 * tau(); }
    public String describe() {
        return "A capacitor discharging: v = V e^(-t/tau). The derivative is negative (current flows out) and is "
             + "proportional to v itself, which is the defining property of exponential decay. The integral approaches V*tau.";
    }
}

class DampedSignal extends Signal {
    DampedSignal() { super("DAMPED RING", 5, 50, "FREQ", "Hz"); }
    public double valueAt(double t) { return t < 0 ? 0 : amp * Math.exp(-rate * t / 2) * Math.sin(2 * Math.PI * rate * t); }
    public double suggestedSpan() { return 4 / rate; }
    public String describe() {
        return "A ringing RLC circuit. Every peak and trough of f is a zero of f' (the first-derivative test), and the "
             + "envelope shrinks exponentially as resistance dissipates energy.";
    }
}

class SquareSignal extends Signal {
    SquareSignal() { super("SQUARE", 5, 50, "FREQ", "Hz"); }
    public double valueAt(double t) { return (((long) Math.floor(2 * rate * t)) % 2 == 0) ? amp : -amp; }
    public double suggestedSpan() { return 4 / rate; }
    public String describe() {
        return "An ideal digital clock. The derivative is zero except at the edges, where it spikes (slew rate). "
             + "The integral is a triangle wave, which is exactly what an op-amp integrator produces from a square wave.";
    }
}

class NoisySignal extends Signal {
    NoisySignal() { super("NOISY SENSOR", 5, 50, "FREQ", "Hz"); }
    private double noise(double t) {
        double x = Math.sin(Math.round(t * 1e6) * 12.9898) * 43758.5453;
        return x - Math.floor(x) - 0.5;
    }

    public double valueAt(double t) { return amp * Math.sin(2 * Math.PI * rate * t) + 0.08 * amp * noise(t); }
    public double suggestedSpan() { return 4 / rate; }
    public String describe() {
        return "A sensor reading with noise. Differentiating amplifies noise (watch the f' trace explode) while "
             + "integrating averages it out. Turn SMOOTH on in the CHANNELS menu to see a moving average tame the derivative.";
    }
}
