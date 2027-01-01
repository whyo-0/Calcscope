/** Trigger controls shared by the scope model and its front-panel menu. */
public class TriggerSettings {
    public enum Mode { AUTO, NORMAL }
    public Mode mode = Mode.AUTO;
    public boolean rising = true;
    public double level;
    public double hysteresis = 0.01;

    public void nextMode() { mode = mode == Mode.AUTO ? Mode.NORMAL : Mode.AUTO; }
}
