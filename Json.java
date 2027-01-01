/** Minimal JSON string helpers for the provider protocol; does not execute or coerce JSON values. */
public final class Json {
    private Json() { }

    public static String escape(String value) {
        StringBuilder out = new StringBuilder(value.length() + 16);
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '"': out.append("\\\""); break;
                case '\\': out.append("\\\\"); break;
                case '\b': out.append("\\b"); break;
                case '\f': out.append("\\f"); break;
                case '\n': out.append("\\n"); break;
                case '\r': out.append("\\r"); break;
                case '\t': out.append("\\t"); break;
                default:
                    if (c < 0x20) out.append(String.format("\\u%04x", (int) c));
                    else out.append(c);
            }
        }
        return out.toString();
    }

    public static String extract(String json, String key) {
        if (json == null || key == null) return null;
        String needle = "\"" + escape(key) + "\"";
        int from = 0;
        while ((from = json.indexOf(needle, from)) >= 0) {
            int colon = from + needle.length();
            while (colon < json.length() && Character.isWhitespace(json.charAt(colon))) colon++;
            if (colon >= json.length() || json.charAt(colon++) != ':') { from += needle.length(); continue; }
            while (colon < json.length() && Character.isWhitespace(json.charAt(colon))) colon++;
            if (colon < json.length() && json.charAt(colon) == '"') return readString(json, colon);
            from += needle.length();
        }
        return null;
    }

    private static String readString(String json, int quote) {
        StringBuilder value = new StringBuilder();
        for (int i = quote + 1; i < json.length(); i++) {
            char c = json.charAt(i);
            if (c == '"') return value.toString();
            if (c != '\\') { value.append(c); continue; }
            if (++i >= json.length()) return null;
            switch (json.charAt(i)) {
                case '"': value.append('"'); break;
                case '\\': value.append('\\'); break;
                case '/': value.append('/'); break;
                case 'b': value.append('\b'); break;
                case 'f': value.append('\f'); break;
                case 'n': value.append('\n'); break;
                case 'r': value.append('\r'); break;
                case 't': value.append('\t'); break;
                case 'u':
                    if (i + 4 >= json.length()) return null;
                    try { value.append((char) Integer.parseInt(json.substring(i + 1, i + 5), 16)); }
                    catch (NumberFormatException e) { return null; }
                    i += 4;
                    break;
                default: return null;
            }
        }
        return null;
    }
}
