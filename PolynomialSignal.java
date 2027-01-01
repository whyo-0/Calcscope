/** User-defined polynomial signal with normalized input mapped over a 100 ms display interval. */
public class PolynomialSignal extends Signal {
    private double[] coefficients = { 0, -1, 0, 1 };
    public PolynomialSignal() { super("POLYNOMIAL", 1, 1, "SHAPE", "x"); }

    public void setCoefficients(double[] values) {
        if (values == null || values.length == 0 || values.length > 8)
            throw new IllegalArgumentException("Enter between 1 and 8 finite coefficients.");
        for (double value : values) if (!Double.isFinite(value))
            throw new IllegalArgumentException("Polynomial coefficients must be finite.");
        coefficients = values.clone();
    }
    public double[] getCoefficients() { return coefficients.clone(); }
    public double valueAt(double t) {
        double u = Math.max(-1, Math.min(1, 20 * t - 1)), value = 0;
        for (int i = coefficients.length - 1; i >= 0; i--) value = value * u + coefficients[i];
        return amp * value;
    }
    public double suggestedSpan() { return 0.1; }
    public String describe() {
        return "A user-defined polynomial f(u) = c0 + c1*u + ... with u mapped from -1 to 1 across the 100 ms display interval.";
    }
}
