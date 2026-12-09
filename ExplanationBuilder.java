/** Turns computed facts into plain English. Java does the math; this class only words it. */
public class ExplanationBuilder {
    public static String explain(ScopeModel m) {
        StringBuilder sb = new StringBuilder();
        double tA = m.cursorA * m.span(), fA = m.at(m.f, m.cursorA), dA = m.at(m.d, m.cursorA);
        double steepest = Math.max(Math.abs(CalculusEngine.max(m.d)), Math.abs(CalculusEngine.min(m.d)));

        sb.append("At cursor A (t = ").append(CalculusEngine.eng(tA, "s")).append("): f = ")
          .append(CalculusEngine.eng(fA, "V")).append(", slope f' = ")
          .append(CalculusEngine.eng(dA, "V/s")).append(". ");
        if (Math.abs(dA) < 0.05 * steepest)
            sb.append("The slope is nearly zero, so the curve is flat here: a peak, a trough, or a plateau.");
        else if (dA > 0)
            sb.append("The slope is positive, so f is rising").append(dA > 0.7 * steepest ? " near its steepest rate." : ".");
        else
            sb.append("The slope is negative, so f is falling").append(dA < -0.7 * steepest ? " near its steepest rate." : ".");

        sb.append("\n");
        if (m.tooNoisy) {
            sb.append("f' changes sign dozens of times, which is noise, not real peaks. Differentiation amplifies "
                    + "fast wiggles. Turn SMOOTH on in CHANNELS.");
        } else {
            int maxes = 0, mins = 0;
            for (double[] c : m.critical) { if (c[1] > 0) maxes++; else mins++; }
            sb.append("First-derivative test (bisection): ").append(maxes).append(" maxima and ")
              .append(mins).append(" minima in view.");
        }

        double area = m.at(m.in, m.cursorB) - m.at(m.in, m.cursorA);
        sb.append("\nIntegral from A to B = ").append(CalculusEngine.eng(area, "V\u00b7s"))
          .append(" (the shaded area; negative area counts against the total).");
        sb.append("\n\n").append(m.signal.describe());
        return sb.toString();
    }
}
