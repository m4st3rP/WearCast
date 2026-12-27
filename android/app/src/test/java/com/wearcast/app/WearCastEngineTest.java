package com.wearcast.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TimeZone;
import org.junit.Test;

/**
 * JVM unit tests verifying WearCastEngine parity directly against the shared
 * src/lib/utils/golden-vectors.json fixture, layering advice, and schedule delay logic.
 */
public class WearCastEngineTest {

    private WearCastEngine.OutfitConfig defaultConfig(String activity, double sensitivity) {
        return new WearCastEngine.OutfitConfig(22, 19, 14, 4, 0, 40, sensitivity, activity);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> loadGoldenVectors() throws IOException {
        Path[] candidates = new Path[] {
            Paths.get("../../src/lib/utils/golden-vectors.json"),
            Paths.get("../src/lib/utils/golden-vectors.json"),
            Paths.get("src/lib/utils/golden-vectors.json")
        };
        Path found = null;
        for (Path candidate : candidates) {
            if (Files.isRegularFile(candidate)) {
                found = candidate;
                break;
            }
        }
        assertNotNull("Could not locate src/lib/utils/golden-vectors.json", found);
        String raw = new String(Files.readAllBytes(found), StandardCharsets.UTF_8);
        return (Map<String, Object>) new MiniJsonParser(raw).parseValue();
    }

    @Test
    @SuppressWarnings("unchecked")
    public void utciMatchesSharedGoldenVectorsAndContinuity() throws IOException {
        Map<String, Object> root = loadGoldenVectors();
        List<Map<String, Object>> vectors = (List<Map<String, Object>>) root.get("utciVectors");
        assertNotNull(vectors);
        assertFalse(vectors.isEmpty());

        for (Map<String, Object> v : vectors) {
            String name = (String) v.get("name");
            double tempC = ((Number) v.get("tempC")).doubleValue();
            double rh = ((Number) v.get("rh")).doubleValue();
            double windKmh = ((Number) v.get("windKmh")).doubleValue();
            double solar = ((Number) v.get("solar")).doubleValue();
            double expectedMin = ((Number) v.get("expectedMin")).doubleValue();
            double expectedMax = ((Number) v.get("expectedMax")).doubleValue();

            double actual = WearCastEngine.calculateUtciCelsius(tempC, rh, windKmh, solar);
            assertTrue(
                name + " actual=" + actual + " not in [" + expectedMin + ", " + expectedMax + "]",
                actual >= expectedMin && actual <= expectedMax
            );
        }

        // Continuity checks around former discontinuity points (8, 24, 34°C)
        assertTrue(
            Math.abs(
                WearCastEngine.calculateUtciCelsius(7.99, 50, 36, 0) -
                WearCastEngine.calculateUtciCelsius(8.01, 50, 36, 0)
            ) < 0.2
        );
        assertTrue(
            Math.abs(
                WearCastEngine.calculateUtciCelsius(23.99, 50, 36, 0) -
                WearCastEngine.calculateUtciCelsius(24.01, 50, 36, 0)
            ) < 0.2
        );
        assertTrue(
            Math.abs(
                WearCastEngine.calculateUtciCelsius(33.99, 50, 36, 0) -
                WearCastEngine.calculateUtciCelsius(34.01, 50, 36, 0)
            ) < 0.2
        );
    }

    @Test
    @SuppressWarnings("unchecked")
    public void outfitMatchesSharedGoldenVectorsAndEdgeCases() throws IOException {
        Map<String, Object> root = loadGoldenVectors();
        List<Map<String, Object>> vectors = (List<Map<String, Object>>) root.get("outfitVectors");
        assertNotNull(vectors);
        assertFalse(vectors.isEmpty());

        for (Map<String, Object> v : vectors) {
            String name = (String) v.get("name");
            double utciC = ((Number) v.get("utciC")).doubleValue();
            int precipProb = ((Number) v.get("precipProb")).intValue();
            double windKmh = ((Number) v.get("windKmh")).doubleValue();
            double uvIndex = ((Number) v.get("uvIndex")).doubleValue();
            int weatherCode = v.get("weatherCode") != null ? ((Number) v.get("weatherCode")).intValue() : -1;
            double precipMm = v.get("precipMm") != null ? ((Number) v.get("precipMm")).doubleValue() : 0.0;
            String activity = (String) v.get("activity");
            double sensitivity = ((Number) v.get("sensitivity")).doubleValue();
            String expectedTops = (String) v.get("expectedTops");
            String expectedBottoms = (String) v.get("expectedBottoms");
            Boolean expectedHasUmbrella = (Boolean) v.get("expectedHasUmbrella");

            WearCastEngine.OutfitResult result = WearCastEngine.evaluateOutfit(
                utciC,
                precipProb,
                windKmh,
                uvIndex,
                weatherCode,
                precipMm,
                null,
                defaultConfig(activity, sensitivity)
            );
            assertEquals(name + " tops", expectedTops, result.tops);
            assertEquals(name + " bottoms", expectedBottoms, result.bottoms);
            if (expectedHasUmbrella != null) {
                assertEquals(
                    name + " umbrella",
                    expectedHasUmbrella.booleanValue(),
                    result.accessories.contains("Compact Umbrella")
                );
            }
        }

        // Commute (+2°C shift): 13°C -> 15°C perceived => Sweater / Hoodie
        WearCastEngine.OutfitResult commute = WearCastEngine.evaluateOutfit(
            13.0, 10, 10, 2, defaultConfig("commute", 0)
        );
        assertEquals(15.0, commute.perceivedUtciC, 0.01);
        assertEquals("Sweater / Hoodie", commute.tops);

        // Active + windy in jacket band: 6°C + 5.5 = 11.5°C => Long Sleeve & Wind Shell
        WearCastEngine.OutfitResult activeWindy = WearCastEngine.evaluateOutfit(
            6.0, 10, 30, 2, defaultConfig("active", 0)
        );
        assertEquals("Long Sleeve & Wind Shell", activeWindy.tops);

        // Freezing + rainy + deep cold scarf threshold (accessoriesTemp 0 - 4 = -4)
        WearCastEngine.OutfitResult freezingRain = WearCastEngine.evaluateOutfit(
            -5.0, 80, 15, 0, defaultConfig("casual", 0)
        );
        assertEquals("Sweater & Insulated Waterproof Coat", freezingRain.tops);
        assertTrue(freezingRain.accessories.contains("Warm Gloves"));
        assertTrue(freezingRain.accessories.contains("Scarf or Neck Gaiter"));
        assertTrue(freezingRain.accessories.contains("Compact Umbrella"));

        // Freezing rain WMO code 67: high-traction boots and NO umbrella
        WearCastEngine.OutfitResult icyRain = WearCastEngine.evaluateOutfit(
            0.0, 85, 18, 0, 67, 2.0, null, defaultConfig("casual", 0)
        );
        assertTrue(icyRain.isFreezingPrecip);
        assertEquals("High-Traction Waterproof Boots", icyRain.footwear);
        assertFalse(icyRain.accessories.contains("Compact Umbrella"));
    }

    @Test
    public void representativeDayUtciMatches35thPercentile() {
        double[] springDay = new double[] { 4.0, 8.0, 12.0, 16.0, 19.0, 20.0, 17.0, 13.0 };
        double rep = WearCastEngine.computeRepresentativeDayUtci(springDay);
        assertEquals(12.0, rep, 0.01);
    }

    @Test
    public void buildDaySummaryIncludesLayeringAdviceForLargeSwing() {
        WearCastEngine.OutfitConfig cfg = defaultConfig("casual", 0);
        int[] hours = new int[] { 7, 9, 13, 15, 19, 21 };
        double[] utcis = new double[] { 6.0, 8.0, 21.0, 23.0, 12.0, 10.0 };
        int[] precips = new int[] { 10, 10, 5, 5, 10, 10 };
        double[] winds = new double[] { 8, 8, 8, 8, 8, 8 };
        double[] uvs = new double[] { 1, 2, 6, 5, 0, 0 };
        boolean[] isDays = new boolean[] { true, true, true, true, false, false };

        double rep = WearCastEngine.computeRepresentativeDayUtci(utcis);
        WearCastEngine.OutfitResult base = WearCastEngine.evaluateOutfit(rep, 10, 8, 6, cfg);

        String metricBody = WearCastEngine.buildDaySummary(
            base, hours, utcis, precips, winds, uvs, isDays, true, cfg
        );
        assertTrue(metricBody, metricBody.contains("layer so you can shed to t-shirt"));
        assertTrue(metricBody, metricBody.contains("°C"));

        String imperialBody = WearCastEngine.buildDaySummary(
            base, hours, utcis, precips, winds, uvs, isDays, false, cfg
        );
        assertTrue(imperialBody, imperialBody.contains("°F"));
    }

    @Test
    public void scheduleWindowsNotificationIdsAndDailyDelayMatchWeb() {
        assertEquals(20261228, WearCastEngine.notificationIdForDate("2026-12-28"));
        assertEquals(7001, WearCastEngine.notificationIdForDate("invalid"));

        int[] workday = WearCastEngine.resolveScheduleWindowHours("workday", 8, 18, 7);
        assertEquals(8, workday[0]);
        assertEquals(18, workday[1]);

        int[] custom = WearCastEngine.resolveScheduleWindowHours("custom", 10, 20, 7);
        assertEquals(10, custom[0]);
        assertEquals(20, custom[1]);

        TimeZone utc = TimeZone.getTimeZone("UTC");
        Calendar now = Calendar.getInstance(utc);
        now.set(2026, Calendar.MAY, 1, 8, 0, 0);
        now.set(Calendar.MILLISECOND, 0);

        // Daily delay when 07:00 already passed at 08:00 -> tomorrow 07:00 (23h)
        long dailyDelay = WearCastEngine.computeNextDailyDelayMs(
            "07:00",
            now.getTimeInMillis(),
            utc
        );
        assertEquals(23L * 3600_000L, dailyDelay);

        // Covered until May 15 -> next uncovered run is May 16 at 07:00 UTC (14 days + 23 hours later)
        long delayMs = WearCastEngine.computeNextUncoveredDelayMs(
            "07:00",
            "2026-05-15",
            now.getTimeInMillis(),
            utc
        );
        long expectedMs = ((14L * 24L) + 23L) * 3600_000L;
        assertEquals(expectedMs, delayMs);
    }

    /** Minimal zero-dependency JSON parser for reading golden-vectors.json in pure JVM tests. */
    private static final class MiniJsonParser {
        private final String src;
        private int pos = 0;

        MiniJsonParser(String src) {
            this.src = src;
        }

        Object parseValue() {
            skipWs();
            char ch = src.charAt(pos);
            if (ch == '{') return parseObject();
            if (ch == '[') return parseArray();
            if (ch == '"') return parseString();
            if (ch == 't') { pos += 4; return Boolean.TRUE; }
            if (ch == 'f') { pos += 5; return Boolean.FALSE; }
            if (ch == 'n') { pos += 4; return null; }
            return parseNumber();
        }

        private Map<String, Object> parseObject() {
            pos++; // '{'
            Map<String, Object> map = new LinkedHashMap<>();
            skipWs();
            if (src.charAt(pos) == '}') {
                pos++;
                return map;
            }
            while (true) {
                skipWs();
                String key = parseString();
                skipWs();
                pos++; // ':'
                Object value = parseValue();
                map.put(key, value);
                skipWs();
                if (src.charAt(pos) == ',') {
                    pos++;
                } else {
                    pos++; // '}'
                    return map;
                }
            }
        }

        private List<Object> parseArray() {
            pos++; // '['
            List<Object> list = new ArrayList<>();
            skipWs();
            if (src.charAt(pos) == ']') {
                pos++;
                return list;
            }
            while (true) {
                list.add(parseValue());
                skipWs();
                if (src.charAt(pos) == ',') {
                    pos++;
                } else {
                    pos++; // ']'
                    return list;
                }
            }
        }

        private String parseString() {
            pos++; // '"'
            StringBuilder sb = new StringBuilder();
            while (pos < src.length()) {
                char c = src.charAt(pos++);
                if (c == '"') return sb.toString();
                if (c == '\\') {
                    char esc = src.charAt(pos++);
                    if (esc == '"' || esc == '\\' || esc == '/') sb.append(esc);
                    else if (esc == 'n') sb.append('\n');
                    else if (esc == 'r') sb.append('\r');
                    else if (esc == 't') sb.append('\t');
                    else sb.append(esc);
                } else {
                    sb.append(c);
                }
            }
            return sb.toString();
        }

        private Number parseNumber() {
            int start = pos;
            while (pos < src.length()) {
                char c = src.charAt(pos);
                if ((c >= '0' && c <= '9') || c == '-' || c == '+' || c == '.' || c == 'e' || c == 'E') {
                    pos++;
                } else {
                    break;
                }
            }
            String token = src.substring(start, pos);
            return token.indexOf('.') >= 0 || token.indexOf('e') >= 0 || token.indexOf('E') >= 0
                ? Double.parseDouble(token)
                : Long.parseLong(token);
        }

        private void skipWs() {
            while (pos < src.length() && Character.isWhitespace(src.charAt(pos))) {
                pos++;
            }
        }
    }
}
