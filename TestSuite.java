import com.sun.net.httpserver.HttpServer;
import java.awt.image.BufferedImage;
import java.net.InetSocketAddress;
import java.nio.file.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

/** Dependency-free test runner. Run: java -Djava.awt.headless=true TestSuite */
public class TestSuite {
    interface Body { void run() throws Exception; }
    static int passed = 0, failed = 0;

    static void test(String name, Body b) {
        try { b.run(); passed++; System.out.println("PASS  " + name); }
        catch (Throwable t) { failed++; System.out.println("FAIL  " + name + "  -> " + t); }
    }
    static void check(boolean c, String msg) { if (!c) throw new AssertionError(msg); }
    static void near(double a, double b, double tol, String msg) { check(Math.abs(a - b) <= tol, msg + " (got " + a + ", expected " + b + ")"); }
    static void throwsIae(Body b, String msg) {
        try { b.run(); } catch (IllegalArgumentException e) { return; } catch (Exception e) { throw new AssertionError(msg + ": wrong exception " + e); }
        throw new AssertionError(msg + ": no exception");
    }
    static LlmProvider fake(String name, String reply) {
        return new LlmProvider() { public String name() { return name; } public String complete(String s, String u) throws LlmException { if (reply == null) throw new LlmException("boom"); return reply; } };
    }
    static LlmService.Result ask(LlmService svc) throws Exception {
        CompletableFuture<LlmService.Result> f = new CompletableFuture<>();
        svc.submit("d", "q", () -> "LOCAL", f::complete);
        return f.get(3, TimeUnit.SECONDS);
    }

    public static void main(String[] args) throws Exception {
        // ---------- calculus accuracy ----------
        test("derivative of sin matches cos (2nd order accuracy)", () -> {
            int n = 1000; double dt = 2 * Math.PI / (n - 1); double[] y = new double[n]; double worst = 0;
            for (int i = 0; i < n; i++) y[i] = Math.sin(i * dt);
            double[] d = CalculusEngine.derivative(y, dt);
            for (int i = 1; i < n - 1; i++) worst = Math.max(worst, Math.abs(d[i] - Math.cos(i * dt)));
            check(worst < 1e-5, "max error " + worst);
        });
        test("derivative error shrinks ~4x when step halves", () -> {
            double e1 = derivErr(200), e2 = derivErr(400);
            check(e1 / e2 > 3.5 && e1 / e2 < 4.5, "ratio " + e1 / e2);
        });
        test("cumulative trapezoid integral of cos = sin", () -> {
            int n = 1001; double dt = (Math.PI / 2) / (n - 1); double[] y = new double[n];
            for (int i = 0; i < n; i++) y[i] = Math.cos(i * dt);
            near(CalculusEngine.cumulativeIntegral(y, dt)[n - 1], 1.0, 1e-6, "integral of cos over [0, pi/2]");
        });
        test("moving average reduces noise energy", () -> {
            Random r = new Random(1); double[] y = new double[500]; for (int i = 0; i < y.length; i++) y[i] = r.nextGaussian();
            check(CalculusEngine.rms(CalculusEngine.smooth(y, 9)) < 0.5 * CalculusEngine.rms(y), "not smoothed");
        });
        test("bisection locates the maximum of a 50 Hz sine at 5 ms", () -> {
            ScopeModel m = new ScopeModel(new SineSignal());
            near(m.critical.get(0)[0], 0.005, 1e-5, "first critical point"); check(m.critical.get(0)[1] > 0, "should be a maximum");
            check(m.critical.size() == 10, "expected 5 maxima + 5 minima, got " + m.critical.size());
        });
        test("inflection points of a sine are its zero crossings", () -> {
            ScopeModel m = new ScopeModel(new SineSignal());
            near(m.inflections.get(0)[0], 0.010, 1e-4, "first inflection");
        });
        test("square wave produces no false critical points", () -> check(new ScopeModel(new SquareSignal()).critical.isEmpty(), "false extrema"));
        test("raw noisy sensor is flagged as noise or heavy; smoothing helps", () -> {
            ScopeModel m = new ScopeModel(new NoisySignal()); int raw = m.critical.size() + (m.tooNoisy ? 99 : 0);
            m.smooth = true; m.recompute(); check(!m.tooNoisy && m.critical.size() < raw, "smoothing did not help: raw=" + raw + " smoothed=" + m.critical.size());
        });
        test("polynomial u^3 - u has 1 max, 1 min, 1 inflection", () -> {
            PolynomialSignal p = new PolynomialSignal(); ScopeModel m = new ScopeModel(p);
            check(m.critical.size() == 2 && m.inflections.size() == 1, "crit=" + m.critical.size() + " infl=" + m.inflections.size());
            near(p.valueAt(0.05), 0, 1e-12, "midpoint u=0"); near(p.valueAt(0.1), 0, 1e-9, "end u=1: 1-1");
        });
        test("RC charge: value at one time constant is 63.2% and derivative at 0 is V/tau", () -> {
            RCChargeSignal rc = new RCChargeSignal(); near(rc.valueAt(0.01), 5 * (1 - Math.exp(-1)), 1e-9, "v(tau)");
            ScopeModel m = new ScopeModel(rc); near(m.d[1], 5 / 0.01, 5 / 0.01 * 0.02, "slope near t=0");
        });
        test("snap125 and engineering formatting", () -> {
            near(CalculusEngine.snap125(0.0031), 0.005, 1e-12, "snap"); near(CalculusEngine.snap125(2), 2, 1e-12, "exact");
            check(CalculusEngine.eng(0.0024, "V").equals("2.4 mV"), CalculusEngine.eng(0.0024, "V")); check(CalculusEngine.eng(1500, "Hz").equals("1.5 kHz"), "kHz");
        });

        // ---------- trigger ----------
        test("rising and falling trigger times on a 50 Hz sine", () -> {
            near(CalculusEngine.findTrigger(t -> 5 * Math.sin(2 * Math.PI * 50 * t), 0, 0.1, 2000, 0, true, 0.25), 0.02, 1e-9, "rising");
            near(CalculusEngine.findTrigger(t -> 5 * Math.sin(2 * Math.PI * 50 * t), 0, 0.1, 2000, 0, false, 0.25), 0.01, 1e-9, "falling");
            near(CalculusEngine.findTrigger(t -> 5 * Math.sin(2 * Math.PI * 50 * t), 0, 0.1, 2000, 2.5, true, 0.25), 1.0 / 600, 1e-9, "level 2.5 V");
        });
        test("hysteresis rejects jitter around the level", () ->
            check(Double.isNaN(CalculusEngine.findTrigger(t -> 0.01 * Math.sin(1e5 * t), 0, 0.01, 5000, 0, true, 0.05)), "jitter triggered"));
        test("no crossing returns NaN", () -> check(Double.isNaN(CalculusEngine.findTrigger(t -> 1.0, 0, 1, 100, 5, true, 0.1)), "should be NaN"));
        test("triggered display starts at the same phase every time", () -> {
            ScopeModel m = new ScopeModel(new SineSignal()); m.trigger.mode = TriggerSettings.Mode.AUTO; m.recompute();
            check(m.triggered, "not locked"); near(m.f[0], 0, 1e-9, "f[0] at trigger");
            m.signal.setAmp(2); m.tdiv = 0.002; m.recompute(); near(m.f[0], 0, 1e-9, "stable after changes");
            m.trigger.level = 99; m.recompute(); check(!m.triggered && m.t0 == 0, "AUTO should free-run when no trigger");
        });
        test("NORMAL mode holds the last stable frame", () -> {
            ScopeModel m = new ScopeModel(new SineSignal()); m.trigger.mode = TriggerSettings.Mode.NORMAL; m.recompute();
            double held = m.t0; m.trigger.level = 99; m.recompute(); check(!m.triggered && m.t0 == held, "t0 changed");
        });

        // ---------- PID ----------
        test("P-only loop leaves steady-state error 1/(1+Kp)", () -> {
            PidSimulator.Result r = PidSimulator.run(4, 0, 0, 1, 30, 0.01); near(r.steadyError, 0.2, 0.01, "error"); check(!r.unstable, "unstable");
        });
        test("integral action removes steady-state error", () -> near(PidSimulator.run(2, 1, 0, 1, 30, 0.01).steadyError, 0, 0.01, "error"));
        test("Routh stability: Ki above (tau1+tau2)(1+Kp)/(tau1*tau2) = 7 is unstable (Kp=1), below is stable", () -> {
            check(PidSimulator.run(1, 20, 0, 1, 20, 0.01).unstable, "Ki=20 not flagged"); check(!PidSimulator.run(1, 3, 0, 1, 20, 0.01).unstable, "Ki=3 wrongly flagged");
        });
        test("controller output respects actuator limits and anti-windup recovers", () -> {
            PidController c = new PidController(1, 5, 0, -10, 10); for (int i = 0; i < 1000; i++) check(c.update(1000, 0, 0.01) <= 10, "over limit");
            double u = c.update(0, 0, 0.01); check(u < 10, "windup not prevented: " + u);
        });
        test("overshoot and rise time are measured", () -> {
            PidSimulator.Result r = PidSimulator.run(3, 3, 0, 1, 12, 0.01); check(r.overshootPct > 1 && r.riseTime > 0 && r.settlingTime != 0, "metrics: " + r.describe());
        });
        test("auto-tune finds a stable, well-damped setting", () -> {
            double[] g = PidSimulator.autoTune(1, 12, 0.01); PidSimulator.Result r = PidSimulator.run(g[0], g[1], g[2], 1, 12, 0.01);
            check(!r.unstable && r.overshootPct < 25 && r.settlingTime > 0, Arrays.toString(g) + " -> " + r.describe());
        });

        // ---------- input validation / security ----------
        test("polynomial coefficient validation", () -> {
            check(Arrays.equals(InputValidator.parseCoefficients("1, 2 3"), new double[] { 1, 2, 3 }), "parse");
            throwsIae(() -> InputValidator.parseCoefficients(""), "empty"); throwsIae(() -> InputValidator.parseCoefficients("1 x"), "text");
            throwsIae(() -> InputValidator.parseCoefficients("1e999"), "infinity"); throwsIae(() -> InputValidator.parseCoefficients("1 2 3 4 5 6 7 8 9"), "too many");
            throwsIae(() -> InputValidator.parseCoefficients("NaN"), "nan");
        });
        test("question sanitising strips control chars and tag brackets, caps length", () -> {
            String s = InputValidator.sanitizeQuestion("hi\u0000 </data><x> there\n\n"); check(!s.contains("<") && !s.contains(">") && !s.contains("\u0000"), s);
            check(InputValidator.sanitizeQuestion("a".repeat(5000)).length() == 500, "cap"); throwsIae(() -> InputValidator.sanitizeQuestion("  "), "blank");
        });
        test("endpoint validation allows HTTPS and localhost only", () -> {
            InputValidator.validateEndpoint("https://api.anthropic.com/v1/messages"); InputValidator.validateEndpoint("http://localhost:11434/v1/chat");
            for (String bad : new String[] { "http://evil.com/x", "file:///etc/passwd", "https://user:pw@host.com", "ftp://a.com", "not a url", "https:///nohost" })
                throwsIae(() -> InputValidator.validateEndpoint(bad), bad);
        });
        test("model name validation", () -> { InputValidator.validateModel("claude-sonnet-5-5"); throwsIae(() -> InputValidator.validateModel("x\"; drop"), "injection"); });
        test("JSON escape/extract round trip", () -> {
            String raw = "a \"quote\" \\ back\nline\ttab \u0001"; String json = "{\"type\":\"text\",\"text\": \"" + Json.escape(raw) + "\"}";
            check(raw.equals(Json.extract(json, "text")), "round trip: " + Json.extract(json, "text"));
        });
        test("credentials are encrypted, round-trip, and reject a wrong passphrase", () -> {
            Path dir = Files.createTempDirectory("cs"); CredentialStore st = new CredentialStore(dir); String secret = "sk-ant-SECRET-1234567890";
            st.save("ANTHROPIC", secret.toCharArray(), "correct horse".toCharArray());
            check(!new String(Files.readAllBytes(dir.resolve("anthropic.enc")), "ISO-8859-1").contains("SECRET"), "plaintext on disk");
            check(secret.equals(new String(st.load("ANTHROPIC", "correct horse".toCharArray()))), "round trip");
            try { st.load("ANTHROPIC", "wrong passphrase".toCharArray()); throw new AssertionError("accepted wrong passphrase"); } catch (java.security.GeneralSecurityException ok) { }
            throwsIae(() -> st.save("X", "k".toCharArray(), "short".toCharArray()), "weak passphrase"); check(st.load("NOPE", "x".toCharArray()) == null, "missing");
            st.delete("ANTHROPIC"); check(!st.exists("ANTHROPIC"), "delete");
        });
        test("settings default to offline and reload safely", () -> {
            Path dir = Files.createTempDirectory("cs2"); check(new AppSettings(dir).offline, "default offline");
            AppSettings s = new AppSettings(dir); s.offline = false; s.model = "gpt-4o-mini"; s.save();
            AppSettings r = new AppSettings(dir); check(!r.offline && r.model.equals("gpt-4o-mini"), "reload");
            Files.write(dir.resolve("settings.properties"), "endpoint=http://evil.com\nmodel=ok\n".getBytes()); check(new AppSettings(dir).endpoint.startsWith("https://"), "corrupt endpoint kept");
        });

        // ---------- LLM integration & failure handling ----------
        test("LLM answer is used and sanitised", () -> {
            LlmService.Result r = ask(new LlmService(fake("F", "Hello\u0007 world\n\n\n\nbye"), new RateLimiter(5, 1000))); check(r.fromLlm() && r.text().equals("Hello world\n\nbye"), r.text());
            check(LlmService.sanitize("x".repeat(9000)).length() <= 4003, "cap");
        });
        test("provider failure falls back to local analysis", () -> { LlmService.Result r = ask(new LlmService(fake("F", null), new RateLimiter(5, 1000))); check(!r.fromLlm() && r.text().equals("LOCAL") && r.note().contains("unavailable"), r.note()); });
        test("empty AI reply falls back", () -> check(!ask(new LlmService(fake("F", "   "), new RateLimiter(5, 1000))).fromLlm(), "empty accepted"));
        test("offline service (no provider) answers locally", () -> { LlmService.Result r = ask(new LlmService(null, new RateLimiter(5, 1000))); check(!r.fromLlm() && r.text().equals("LOCAL"), "offline"); });
        test("rate limiter blocks the 4th request in a window, then recovers", () -> {
            AtomicLong now = new AtomicLong(0); RateLimiter rl = new RateLimiter(3, 1000, now::get);
            check(rl.tryAcquire() && rl.tryAcquire() && rl.tryAcquire() && !rl.tryAcquire(), "limit"); now.set(1001); check(rl.tryAcquire(), "recover");
            LlmService svc = new LlmService(fake("F", "ok"), new RateLimiter(1, 60000)); check(ask(svc).fromLlm() && ask(svc).note().contains("Rate limit"), "service limiter");
        });
        test("newer request cancels the older one; UI thread is never blocked", () -> {
            AtomicInteger callbacks = new AtomicInteger(); CountDownLatch done = new CountDownLatch(1);
            LlmProvider slow = new LlmProvider() { public String name() { return "S"; }
                public String complete(String s, String u) throws LlmException { try { Thread.sleep(u.contains("first") ? 1500 : 10); } catch (InterruptedException e) { throw new LlmException("cancelled"); } return "r"; } };
            LlmService svc = new LlmService(slow, new RateLimiter(10, 1000)); long t0 = System.nanoTime();
            svc.submit("d", "first", () -> "L", r -> callbacks.incrementAndGet());
            svc.submit("d", "second", () -> "L", r -> { callbacks.incrementAndGet(); done.countDown(); });
            check((System.nanoTime() - t0) / 1e6 < 50, "submit blocked the caller"); check(done.await(3, TimeUnit.SECONDS), "second never finished"); Thread.sleep(100);
            check(callbacks.get() == 1, "stale callback delivered: " + callbacks.get());
        });
        HttpServer srv = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0); AtomicReference<String> seenKey = new AtomicReference<>(), seenBody = new AtomicReference<>();
        srv.createContext("/ok", ex -> { seenKey.set(ex.getRequestHeaders().getFirst("x-api-key")); seenBody.set(new String(ex.getRequestBody().readAllBytes()));
            byte[] b = "{\"content\":[{\"type\":\"text\",\"text\":\"Line1\\nSay \\\"hi\\\"\"}]}".getBytes(); ex.sendResponseHeaders(200, b.length); ex.getResponseBody().write(b); ex.close(); });
        srv.createContext("/err", ex -> { byte[] b = "secret-details".getBytes(); ex.sendResponseHeaders(500, b.length); ex.getResponseBody().write(b); ex.close(); });
        srv.createContext("/slow", ex -> { try { Thread.sleep(2000); } catch (InterruptedException ignored) { } ex.sendResponseHeaders(200, 0); ex.close(); });
        srv.createContext("/junk", ex -> { byte[] b = "<html>nope</html>".getBytes(); ex.sendResponseHeaders(200, b.length); ex.getResponseBody().write(b); ex.close(); });
        srv.start(); String base = "http://127.0.0.1:" + srv.getAddress().getPort();
        test("HTTP provider: request format, key header and response parsing", () -> {
            HttpLlmProvider p = new HttpLlmProvider(HttpLlmProvider.Format.ANTHROPIC, base + "/ok", "claude-sonnet-5-5", "sk-test".toCharArray(), Duration.ofSeconds(3));
            check(p.complete("SYS \"q\"", "USER\nline").equals("Line1\nSay \"hi\""), "parse"); check("sk-test".equals(seenKey.get()), "key header");
            check(seenBody.get().contains("\"system\":\"SYS \\\"q\\\"\"") && seenBody.get().contains("USER\\nline"), "body escaping: " + seenBody.get());
        });
        test("HTTP provider: errors never leak the key or response body", () -> {
            HttpLlmProvider p = new HttpLlmProvider(HttpLlmProvider.Format.OPENAI, base + "/err", "gpt-4o-mini", "sk-LEAKME".toCharArray(), Duration.ofSeconds(3));
            try { p.complete("s", "u"); throw new AssertionError("no error"); } catch (LlmException e) { check(e.getMessage().equals("HTTP 500") && !e.getMessage().contains("LEAKME") && !e.getMessage().contains("secret"), e.getMessage()); }
        });
        test("HTTP provider: timeout is enforced", () -> {
            HttpLlmProvider p = new HttpLlmProvider(HttpLlmProvider.Format.ANTHROPIC, base + "/slow", "m", "k".toCharArray(), Duration.ofMillis(300)); long t0 = System.nanoTime();
            try { p.complete("s", "u"); throw new AssertionError("no timeout"); } catch (LlmException e) { check((System.nanoTime() - t0) / 1e6 < 1500 && e.getMessage().contains("timed out"), e.getMessage()); }
        });
        test("HTTP provider: malformed response is a safe failure", () -> {
            HttpLlmProvider p = new HttpLlmProvider(HttpLlmProvider.Format.ANTHROPIC, base + "/junk", "m", "k".toCharArray(), Duration.ofSeconds(2));
            try { p.complete("s", "u"); throw new AssertionError("accepted junk"); } catch (LlmException e) { check(e.getMessage().contains("Unexpected"), e.getMessage()); }
        });
        test("HTTP provider rejects insecure endpoints and empty keys", () -> {
            throwsIae(() -> new HttpLlmProvider(HttpLlmProvider.Format.OPENAI, "http://example.com/v1", "m", "k".toCharArray(), Duration.ofSeconds(1)), "http");
            throwsIae(() -> new HttpLlmProvider(HttpLlmProvider.Format.OPENAI, "https://example.com/v1", "m", new char[0], Duration.ofSeconds(1)), "no key");
        });
        test("snapshots contain app-computed numbers and respect the privacy toggle", () -> {
            ScopeModel m = new ScopeModel(new DampedSignal()); String full = SnapshotBuilder.forScope(m, true), min = SnapshotBuilder.forScope(m, false);
            check(full.contains("maximum at t=") && full.contains("integral A to B") && full.contains("DAMPED RING"), full);
            check(!min.contains("cursor A") && !min.contains("maximum at") && min.contains("RMS"), "privacy toggle leaks: " + min);
            check(SnapshotBuilder.forPid(PidSimulator.run(2, 1, 0, 1, 12, 0.01)).contains("overshoot_percent"), "pid snapshot");
        });

        // ---------- application state ----------
        test("switching signals keeps the model consistent", () -> {
            for (Signal s : Signal.library()) { ScopeModel m = new ScopeModel(s);
                for (double v : m.f) check(!Double.isNaN(v) && !Double.isInfinite(v), s.getName() + " NaN"); check(m.tdiv > 0 && m.critical != null && m.inflections != null, s.getName()); }
        });
        test("explanation text reflects state", () -> {
            ScopeModel m = new ScopeModel(new RCChargeSignal()); String t = ExplanationBuilder.explain(m); check(t.contains("cursor A") && t.contains("capacitor"), t);
            m.cursorA = 0.0; check(ExplanationBuilder.explain(m).contains("rising"), "slope text");
        });

        // ---------- performance ----------
        test("performance: a data-changing frame and a cursor-only frame fit the 60 FPS budget", () -> {
            ScopeModel m = new ScopeModel(new NoisySignal()); m.smooth = true; m.trigger.mode = TriggerSettings.Mode.AUTO; m.recompute();
            ScopePanel p = new ScopePanel(m); p.setSize(820, 620); BufferedImage img = new BufferedImage(820, 620, BufferedImage.TYPE_INT_RGB);
            for (int i = 0; i < 40; i++) { m.signal.setRate(50 + i % 5); m.recompute(); paint(p, img); }
            long t0 = System.nanoTime(); for (int i = 0; i < 200; i++) { m.signal.setRate(50 + i % 5); m.recompute(); } double calc = ms(t0, 200);
            t0 = System.nanoTime(); for (int i = 0; i < 100; i++) { m.signal.setRate(50 + i % 5); m.recompute(); paint(p, img); } double dataFrame = ms(t0, 100);
            t0 = System.nanoTime(); for (int i = 0; i < 200; i++) { m.cursorA = (i % 100) / 100.0; paint(p, img); } double cursorFrame = ms(t0, 200);
            double hqMs = 0; for (int i = 0; i < 20; i++) { p.settleQuality(); paint(p, img); hqMs += p.lastSceneMs / 20; }
            t0 = System.nanoTime(); for (int i = 0; i < 200; i++) PidSimulator.run(2, 1, 0.2, 1, 12, 0.01); double pid = ms(t0, 200);
            System.out.printf("      math %.2f ms | dragging frame (recompute+fast paint) %.2f ms | cursor/sweep frame %.2f ms | idle full-quality redraw %.2f ms | PID sim %.2f ms  [60 FPS = 16.7 ms]%n", calc, dataFrame, cursorFrame, hqMs, pid);
            check(hqMs < 40, "full-quality redraw too slow");
            check(calc < 3 && pid < 3 && dataFrame < 16.7 && cursorFrame < 8, "over budget");
        });
        srv.stop(0);
        System.out.println("\n" + passed + " passed, " + failed + " failed"); System.exit(failed == 0 ? 0 : 1);
    }

    static double ms(long t0, int n) { return (System.nanoTime() - t0) / (double) n / 1e6; }
    static void paint(ScopePanel p, BufferedImage img) { java.awt.Graphics2D g = img.createGraphics(); p.paint(g); g.dispose(); }
    static double derivErr(int n) {
        double dt = 2 * Math.PI / (n - 1), worst = 0; double[] y = new double[n]; for (int i = 0; i < n; i++) y[i] = Math.sin(i * dt);
        double[] d = CalculusEngine.derivative(y, dt); for (int i = 1; i < n - 1; i++) worst = Math.max(worst, Math.abs(d[i] - Math.cos(i * dt))); return worst;
    }
}
