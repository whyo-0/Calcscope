import javax.swing.*;
import java.awt.*;
import java.awt.event.*;
import java.awt.geom.*;

/** The scope screen: grid, three stacked traces, cursors, tangent, shaded area, measurements. */
public class ScopePanel extends JPanel {
    static final Color BG = new Color(5, 14, 11), GRID = new Color(34, 72, 54);
    static final Color[] COL = { new Color(255, 214, 0), new Color(53, 224, 255), new Color(255, 90, 220) };
    static final String[] NAME = { "CH1  f(t)", "CH2  f'(t)", "MATH  \u222bf dt" };
    static final String[] UNIT = { "V", "V/s", "V\u00b7s" };
    static final Color CUR_A = new Color(240, 240, 240), CUR_B = new Color(255, 140, 40);

    private final ScopeModel m;
    private Runnable onChange = () -> { };
    private int sx, sy, sw, sh;
    private double divW, divH;
    private final double[] vdiv = new double[3], zero = new double[3];
    private final javax.swing.Timer qualitySettle = new javax.swing.Timer(120, e -> settleQuality());
    private boolean highQuality = true;
    public double lastSceneMs;

    public ScopePanel(ScopeModel m) {
        this.m = m;
        setPreferredSize(new Dimension(820, 620));
        setBackground(new Color(24, 26, 28));
        qualitySettle.setRepeats(false);
        MouseAdapter ma = new MouseAdapter() {
            public void mousePressed(MouseEvent e) { move(e); }
            public void mouseDragged(MouseEvent e) { move(e); }
            public void mouseReleased(MouseEvent e) { settleQuality(); }
        };
        addMouseListener(ma); addMouseMotionListener(ma);
    }
    public void setOnChange(Runnable r) { onChange = r; }
    public void settleQuality() { highQuality = true; qualitySettle.stop(); repaint(); }

    private void move(MouseEvent e) {
        highQuality = false;
        qualitySettle.restart();
        double fr = Math.max(0, Math.min(1, (e.getX() - sx) / (double) sw));
        if (SwingUtilities.isRightMouseButton(e) || e.isShiftDown()) m.cursorB = fr; else m.cursorA = fr;
        repaint(); onChange.run();
    }

    private double py(int b, double v) { return zero[b] - v / vdiv[b] * divH; }
    private double px(double frac) { return sx + frac * sw; }

    private void scale(int b, double[] y) {
        double mn = CalculusEngine.min(y), mx = CalculusEngine.max(y), zd, up, down;
        if (mn >= -1e-12) { zd = 0.7; up = 3.0; down = 0.5; }
        else if (mx <= 1e-12) { zd = 3.3; up = 0.5; down = 3.0; }
        else { zd = 2; up = 1.8; down = 1.8; }
        double need = Math.max(mx / up, -mn / down);
        vdiv[b] = need <= 1e-12 ? 1 : CalculusEngine.snap125(need);
        zero[b] = sy + b * 4 * divH + (4 - zd) * divH;
    }

    @Override protected void paintComponent(Graphics gr) {
        long started = System.nanoTime();
        super.paintComponent(gr);
        Graphics2D g = (Graphics2D) gr.create();
        g.setRenderingHint(RenderingHints.KEY_RENDERING, highQuality ? RenderingHints.VALUE_RENDER_QUALITY : RenderingHints.VALUE_RENDER_SPEED);
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, highQuality ? RenderingHints.VALUE_ANTIALIAS_ON : RenderingHints.VALUE_ANTIALIAS_OFF);
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, highQuality ? RenderingHints.VALUE_TEXT_ANTIALIAS_ON : RenderingHints.VALUE_TEXT_ANTIALIAS_OFF);
        sx = 40; sy = 34; sw = getWidth() - sx - 14; sh = getHeight() - sy - 70;
        divW = sw / 10.0; divH = sh / 12.0;
        double[][] ys = { m.f, m.d, m.in };
        for (int b = 0; b < 3; b++) scale(b, ys[b]);

        // status bar
        g.setFont(new Font(Font.MONOSPACED, Font.BOLD, 12));
        g.setColor(new Color(255, 176, 0));
        g.drawString("CALCSCOPE   " + m.signal.getName() + "   " + CalculusEngine.eng(m.tdiv, "s") + "/div   "
                + CalculusEngine.eng(ScopeModel.N / m.span(), "Sa/s") + (m.smooth ? "   SMOOTH " + m.window : ""), sx, sy - 12);

        // screen + grid
        g.setColor(BG); g.fillRect(sx, sy, sw, sh);
        for (int i = 0; i <= 10; i++) { g.setColor(GRID); int x = (int) (sx + i * divW); g.drawLine(x, sy, x, sy + sh); }
        for (int j = 0; j <= 12; j++) {
            g.setColor(j % 4 == 0 ? new Color(90, 130, 110) : GRID);
            int y = (int) (sy + j * divH); g.drawLine(sx, y, sx + sw, y);
        }
        for (int b = 0; b < 3; b++) {                                      // zero lines + channel markers
            g.setColor(new Color(COL[b].getRed(), COL[b].getGreen(), COL[b].getBlue(), 110));
            g.setStroke(new BasicStroke(1f, BasicStroke.CAP_BUTT, BasicStroke.JOIN_MITER, 10f, new float[] { 4, 4 }, 0));
            g.drawLine(sx, (int) zero[b], sx + sw, (int) zero[b]);
            g.setStroke(new BasicStroke(1f));
            g.setColor(COL[b]);
            int zy = (int) zero[b];
            g.fillPolygon(new int[] { sx - 12, sx - 12, sx - 3 }, new int[] { zy - 5, zy + 5, zy }, 3);
            g.drawString(b == 2 ? "M" : "" + (b + 1), sx - 30, zy + 4);
        }
        g.setColor(new Color(90, 130, 110)); g.drawRect(sx, sy, sw, sh);

        // traces, clipped to their bands
        for (int b = 0; b < 3; b++) {
            double top = sy + b * 4 * divH;
            Graphics2D c = (Graphics2D) g.create();
            c.clipRect(sx, (int) top, sw, (int) (4 * divH));
            c.setFont(new Font(Font.MONOSPACED, Font.BOLD, 12));
            c.setColor(COL[b]);
            c.drawString(NAME[b] + "   " + CalculusEngine.eng(vdiv[b], UNIT[b]) + "/div" + (m.show[b] ? "" : "   OFF"), sx + 8, (int) top + 15);
            if (m.show[b]) {
                Path2D.Double p = new Path2D.Double();
                for (int i = 0; i < ScopeModel.N; i++) {
                    double x = sx + i * sw / (ScopeModel.N - 1.0);
                    double y = Math.max(top - 60, Math.min(top + 4 * divH + 60, py(b, ys[b][i])));
                    if (i == 0) p.moveTo(x, y); else p.lineTo(x, y);
                }
                c.setStroke(new BasicStroke(5f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
                c.setColor(new Color(COL[b].getRed(), COL[b].getGreen(), COL[b].getBlue(), 45));
                c.draw(p);
                c.setStroke(new BasicStroke(1.6f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
                c.setColor(COL[b]);
                c.draw(p);
            }
            c.dispose();
        }

        // critical points (first-derivative test)
        g.setFont(new Font(Font.MONOSPACED, Font.BOLD, 10));
        for (double[] cp : m.critical) {
            double fr = cp[0] / m.span();
            if (m.show[0]) {
                double x = px(fr), y = py(0, m.at(m.f, fr));
                g.setColor(Color.WHITE); g.draw(new Ellipse2D.Double(x - 5, y - 5, 10, 10));
                g.drawString(cp[1] > 0 ? "MAX" : "MIN", (int) x - 10, (int) (y + (cp[1] > 0 ? -9 : 17)));
            }
            if (m.show[1]) { g.setColor(Color.WHITE); g.draw(new Ellipse2D.Double(px(fr) - 4, zero[1] - 4, 8, 8)); }
        }

        if (m.cursorsOn) drawCursors(g, ys);
        if (m.measureOn) drawMeasure(g);
        drawReadout(g);
        g.dispose();
        lastSceneMs = (System.nanoTime() - started) / 1e6;
    }

    private void drawCursors(Graphics2D g, double[][] ys) {
        double xA = px(m.cursorA), xB = px(m.cursorB);
        int iA = (int) Math.round(m.cursorA * (ScopeModel.N - 1)), iB = (int) Math.round(m.cursorB * (ScopeModel.N - 1));
        if (m.areaOn && m.show[0]) {                                        // shaded integral
            Path2D.Double a = new Path2D.Double();
            int lo = Math.min(iA, iB), hi = Math.max(iA, iB);
            a.moveTo(sx + lo * sw / (ScopeModel.N - 1.0), zero[0]);
            for (int i = lo; i <= hi; i++) a.lineTo(sx + i * sw / (ScopeModel.N - 1.0), py(0, m.f[i]));
            a.lineTo(sx + hi * sw / (ScopeModel.N - 1.0), zero[0]);
            a.closePath();
            Graphics2D c = (Graphics2D) g.create();
            c.clipRect(sx, sy, sw, (int) (4 * divH));
            c.setColor(new Color(255, 214, 0, 70)); c.fill(a);
            c.dispose();
        }
        if (m.tangentOn && m.show[0]) {                                     // tangent line at A
            double slope = m.at(m.d, m.cursorA), v = m.at(m.f, m.cursorA), halfPx = 70;
            double dv = slope * (halfPx / sw * m.span()), dy = dv / vdiv[0] * divH, y0 = py(0, v);
            Graphics2D c = (Graphics2D) g.create();
            c.clipRect(sx, sy, sw, (int) (4 * divH));
            c.setStroke(new BasicStroke(2f)); c.setColor(Color.WHITE);
            c.draw(new Line2D.Double(xA - halfPx, y0 + dy, xA + halfPx, y0 - dy));
            c.dispose();
        }
        for (int b = 0; b < 3; b++) {                                       // dots where A and B meet each trace
            if (!m.show[b]) continue;
            g.setColor(CUR_A); g.fill(new Ellipse2D.Double(xA - 4, py(b, m.at(ys[b], m.cursorA)) - 4, 8, 8));
            g.setColor(CUR_B); g.fill(new Ellipse2D.Double(xB - 4, py(b, m.at(ys[b], m.cursorB)) - 4, 8, 8));
        }
        g.setStroke(new BasicStroke(1f, BasicStroke.CAP_BUTT, BasicStroke.JOIN_MITER, 10f, new float[] { 6, 4 }, 0));
        g.setFont(new Font(Font.MONOSPACED, Font.BOLD, 12));
        g.setColor(CUR_A); g.draw(new Line2D.Double(xA, sy, xA, sy + sh)); g.drawString("A", (int) xA + 4, sy + sh - 6);
        g.setColor(CUR_B); g.draw(new Line2D.Double(xB, sy, xB, sy + sh)); g.drawString("B", (int) xB + 4, sy + sh - 6);
        g.setStroke(new BasicStroke(1f));
    }

    private void drawMeasure(Graphics2D g) {
        String[] lines = { "Vpp  " + CalculusEngine.eng(CalculusEngine.max(m.f) - CalculusEngine.min(m.f), "V"),
                           "RMS  " + CalculusEngine.eng(CalculusEngine.rms(m.f), "V"),
                           "Max  " + CalculusEngine.eng(CalculusEngine.max(m.f), "V"),
                           "Min  " + CalculusEngine.eng(CalculusEngine.min(m.f), "V") };
        int w = 130, h = 14 * lines.length + 10, x = sx + sw - w - 8, y = sy + 24;
        g.setColor(new Color(0, 0, 0, 170)); g.fillRoundRect(x, y, w, h, 8, 8);
        g.setColor(COL[0]); g.setFont(new Font(Font.MONOSPACED, Font.PLAIN, 12));
        for (int i = 0; i < lines.length; i++) g.drawString(lines[i], x + 8, y + 18 + i * 14);
    }

    private void drawReadout(Graphics2D g) {
        double tA = m.cursorA * m.span(), tB = m.cursorB * m.span();
        double fA = m.at(m.f, m.cursorA), fB = m.at(m.f, m.cursorB);
        double area = m.at(m.in, m.cursorB) - m.at(m.in, m.cursorA);
        double secant = Math.abs(tB - tA) < 1e-12 ? 0 : (fB - fA) / (tB - tA);
        int y = sy + sh + 24;
        g.setFont(new Font(Font.MONOSPACED, Font.BOLD, 13));
        g.setColor(CUR_A);
        g.drawString("A  t=" + CalculusEngine.eng(tA, "s") + "  f=" + CalculusEngine.eng(fA, "V")
                + "  f'=" + CalculusEngine.eng(m.at(m.d, m.cursorA), "V/s"), sx, y);
        g.setColor(CUR_B);
        g.drawString("B  t=" + CalculusEngine.eng(tB, "s") + "  f=" + CalculusEngine.eng(fB, "V")
                + "  f'=" + CalculusEngine.eng(m.at(m.d, m.cursorB), "V/s"), sx, y + 20);
        g.setColor(new Color(220, 220, 220));
        g.drawString("\u0394T=" + CalculusEngine.eng(tB - tA, "s"), sx + 470, y);
        g.drawString("\u0394V/\u0394T=" + CalculusEngine.eng(secant, "V/s"), sx + 470, y + 20);
        g.setColor(COL[2]);
        g.drawString("\u222b A\u2192B = " + CalculusEngine.eng(area, "V\u00b7s"), sx, y + 40);
    }
}
