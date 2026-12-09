import javax.swing.*;
import java.awt.*;
import java.awt.event.*;
import java.util.function.*;

/** Rotary knob with 1-2-5 detents. Drag up/down or use the mouse wheel. */
public class Knob extends JComponent {
    private final double[] values;
    private int idx;
    private String label;
    private final Color accent;
    private final DoubleFunction<String> fmt;
    private DoubleConsumer listener = v -> { };
    private int lastY, acc;

    public Knob(String label, double[] values, double start, Color accent, DoubleFunction<String> fmt) {
        this.label = label; this.values = values; this.accent = accent; this.fmt = fmt;
        setNearest(start);
        setPreferredSize(new Dimension(88, 122));
        setCursor(Cursor.getPredefinedCursor(Cursor.N_RESIZE_CURSOR));
        MouseAdapter ma = new MouseAdapter() {
            public void mousePressed(MouseEvent e) { lastY = e.getY(); acc = 0; }
            public void mouseDragged(MouseEvent e) {
                acc += lastY - e.getY(); lastY = e.getY();
                while (acc >= 10) { step(1); acc -= 10; }
                while (acc <= -10) { step(-1); acc += 10; }
            }
            public void mouseWheelMoved(MouseWheelEvent e) { step(-e.getWheelRotation()); }
        };
        addMouseListener(ma); addMouseMotionListener(ma); addMouseWheelListener(ma);
    }

    /** 1-2-5 sequence from 10^minExp up to 10^maxExp. */
    public static double[] sequence(int minExp, int maxExp) {
        java.util.ArrayList<Double> list = new java.util.ArrayList<>();
        for (int e = minExp; e < maxExp; e++)
            for (int m : new int[] { 1, 2, 5 }) list.add(m * Math.pow(10, e));
        list.add(Math.pow(10, maxExp));
        double[] out = new double[list.size()];
        for (int i = 0; i < out.length; i++) out[i] = list.get(i);
        return out;
    }

    public void setListener(DoubleConsumer l) { listener = l; }
    public void setLabel(String s) { label = s; repaint(); }
    public void setNearest(double v) {
        int best = 0;
        for (int i = 1; i < values.length; i++)
            if (Math.abs(Math.log(values[i] / v)) < Math.abs(Math.log(values[best] / v))) best = i;
        idx = best; repaint();
    }
    private void step(int dir) {
        int n = Math.max(0, Math.min(values.length - 1, idx + dir));
        if (n != idx) { idx = n; listener.accept(values[idx]); repaint(); }
    }

    @Override protected void paintComponent(Graphics g0) {
        Graphics2D g = (Graphics2D) g0.create();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        int w = getWidth(), cx = w / 2, cy = 56, r = 27;
        g.setFont(new Font(Font.MONOSPACED, Font.BOLD, 11));
        FontMetrics fm = g.getFontMetrics();
        g.setColor(new Color(170, 175, 170));
        g.drawString(label, cx - fm.stringWidth(label) / 2, 12);
        double sweep = 270.0;
        for (int i = 0; i < values.length; i++) {                      // detent ticks
            double a = Math.toRadians(-135 + sweep * i / (values.length - 1));
            g.setColor(i == idx ? accent : new Color(90, 95, 92));
            g.drawLine((int) (cx + (r + 4) * Math.sin(a)), (int) (cy - (r + 4) * Math.cos(a)),
                       (int) (cx + (r + 8) * Math.sin(a)), (int) (cy - (r + 8) * Math.cos(a)));
        }
        g.setPaint(new GradientPaint(cx - r, cy - r, new Color(95, 100, 105), cx + r, cy + r, new Color(25, 27, 30)));
        g.fillOval(cx - r, cy - r, 2 * r, 2 * r);
        g.setColor(accent); g.setStroke(new BasicStroke(2f));
        g.drawOval(cx - r, cy - r, 2 * r, 2 * r);
        double a = Math.toRadians(-135 + sweep * idx / (values.length - 1));
        g.setStroke(new BasicStroke(3f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
        g.drawLine(cx, cy, (int) (cx + (r - 4) * Math.sin(a)), (int) (cy - (r - 4) * Math.cos(a)));
        String v = fmt.apply(values[idx]);
        g.setFont(new Font(Font.MONOSPACED, Font.BOLD, 12));
        fm = g.getFontMetrics();
        g.setColor(accent);
        g.drawString(v, cx - fm.stringWidth(v) / 2, 110);
        g.dispose();
    }
}
