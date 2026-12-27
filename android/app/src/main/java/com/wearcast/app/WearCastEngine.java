package com.wearcast.app;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Calendar;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;

/**
 * Pure Java thermal, outfit recommendation, layering summary, and schedule delay engine
 * mirroring src/lib/utils/utci.ts and src/lib/utils/recommendation.ts. Kept free of
 * Android framework imports so it can be verified directly against shared golden vectors
 * with plain JVM JUnit tests.
 */
public final class WearCastEngine {

    private WearCastEngine() {}

    public static final class OutfitConfig {
        public final double shortsTempC;
        public final double sweaterTempC;
        public final double jacketTempC;
        public final double heavyJacketTempC;
        public final double accessoriesTempC;
        public final int umbrellaProb;
        public final double sensitivityC;
        public final String activityProfile;

        public OutfitConfig(
            double shortsTempC,
            double sweaterTempC,
            double jacketTempC,
            double heavyJacketTempC,
            double accessoriesTempC,
            int umbrellaProb,
            double sensitivityC,
            String activityProfile
        ) {
            this.shortsTempC = shortsTempC;
            this.sweaterTempC = sweaterTempC;
            this.jacketTempC = jacketTempC;
            this.heavyJacketTempC = heavyJacketTempC;
            this.accessoriesTempC = accessoriesTempC;
            this.umbrellaProb = umbrellaProb;
            this.sensitivityC = sensitivityC;
            this.activityProfile = activityProfile != null ? activityProfile : "casual";
        }
    }

    public static final class OutfitResult {
        public final String tops;
        public final String bottoms;
        public final List<String> accessories;
        public final double perceivedUtciC;
        public final boolean isRaining;
        public final boolean isWindy;
        public final boolean isHighUv;

        public OutfitResult(
            String tops,
            String bottoms,
            List<String> accessories,
            double perceivedUtciC,
            boolean isRaining,
            boolean isWindy,
            boolean isHighUv
        ) {
            this.tops = tops;
            this.bottoms = bottoms;
            this.accessories = accessories;
            this.perceivedUtciC = perceivedUtciC;
            this.isRaining = isRaining;
            this.isWindy = isWindy;
            this.isHighUv = isHighUv;
        }
    }

    private static final class PhaseSummary {
        final String label;
        final double perceivedUtciC;
        final String tops;
        final boolean isRaining;

        PhaseSummary(String label, double perceivedUtciC, String tops, boolean isRaining) {
            this.label = label;
            this.perceivedUtciC = perceivedUtciC;
            this.tops = tops;
            this.isRaining = isRaining;
        }
    }

    private static double round1(double n) {
        return Math.round(n * 10.0) / 10.0;
    }

    private static double smoothPositive(double x, double smoothness) {
        return 0.5 * (x + Math.sqrt(x * x + smoothness));
    }

    private static String formatTempFromCelsius(double tempC, boolean isMetric) {
        double value = isMetric ? tempC : (tempC * 9.0 / 5.0 + 32.0);
        return Math.round(value) + (isMetric ? "°C" : "°F");
    }

    private static String formatTempDeltaFromCelsius(double deltaC, boolean isMetric) {
        double scaled = isMetric ? Math.abs(deltaC) : Math.abs(deltaC) * (9.0 / 5.0);
        long rounded = Math.max(1L, Math.round(scaled));
        return rounded + (isMetric ? "°C" : "°F");
    }

    /**
     * Exact mirror of src/lib/utils/utci.ts#calculateUtciCelsius.
     */
    public static double calculateUtciCelsius(
        double tempC,
        double relativeHumidity,
        double windSpeedKmh,
        double shortwaveRadiation
    ) {
        double t = Double.isFinite(tempC) ? Math.max(-50.0, Math.min(50.0, tempC)) : 15.0;
        double rh = Math.max(
            5.0,
            Math.min(100.0, Double.isFinite(relativeHumidity) ? relativeHumidity : 50.0)
        );
        double windMs = Math.max(
            0.5,
            Math.min(17.0, (Double.isFinite(windSpeedKmh) ? windSpeedKmh : 5.0) / 3.6)
        );
        double solar = Math.max(
            0.0,
            Math.min(1100.0, Double.isFinite(shortwaveRadiation) ? shortwaveRadiation : 0.0)
        );

        double es = 6.1094 * Math.exp((17.625 * t) / (t + 243.04));
        double vp = (rh / 100.0) * es;

        double windAttenuation = 1.0 / (1.0 + 0.08 * windMs);
        double nightCooling = -1.2 * Math.exp(-solar / 25.0);
        double solarWarming = 28.0 * Math.tanh(((solar / 32.0) * windAttenuation) / 28.0);
        double dTmrt = nightCooling + solarWarming;
        double radiationEffect = 0.25 * dTmrt;

        double windDelta = Math.max(0.0, windMs - 0.5);
        double softBelowSkin = smoothPositive(34.0 - t, 16.0);
        double windEffect =
            ((t - 34.0) / 34.0) * (1.15 + 1.25 * (softBelowSkin / 34.0)) * Math.pow(windDelta, 0.65);

        double warmGate = 1.0 / (1.0 + Math.exp(-(t - 20.0) / 3.5));
        double excessVp = smoothPositive(vp - 12.0, 9.0);
        double warmExcessT = smoothPositive(t - 20.0, 9.0);
        double warmHumidity = warmGate * 0.095 * excessVp * (1.0 + warmExcessT * 0.06);

        double coldGate = 1.0 / (1.0 + Math.exp((t - 6.0) / 2.5));
        double dampExcess = smoothPositive(rh - 75.0, 25.0);
        double coldHumidity = -0.028 * coldGate * dampExcess;

        return round1(t + radiationEffect + windEffect + warmHumidity + coldHumidity);
    }

    /**
     * Exact mirror of src/lib/utils/recommendation.ts#computeRepresentativeDayUtci (35th percentile).
     */
    public static double computeRepresentativeDayUtci(double[] hourlyUtciC) {
        if (hourlyUtciC == null || hourlyUtciC.length == 0) return 15.0;
        double[] sorted = Arrays.copyOf(hourlyUtciC, hourlyUtciC.length);
        Arrays.sort(sorted);
        int idx = Math.min(sorted.length - 1, (int) Math.floor((sorted.length - 1) * 0.35));
        return round1(sorted[idx]);
    }

    /**
     * Exact mirror of src/lib/utils/recommendation.ts#getPointRecommendation.
     */
    public static OutfitResult evaluateOutfit(
        double utciC,
        int precipProb,
        double windKmh,
        double uvIndex,
        OutfitConfig cfg
    ) {
        double metabolicShift = "active".equals(cfg.activityProfile)
            ? 5.5
            : "commute".equals(cfg.activityProfile) ? 2.0 : 0.0;
        double perceivedUtciC = round1(utciC - cfg.sensitivityC + metabolicShift);

        boolean isRaining = precipProb >= cfg.umbrellaProb;
        boolean isWindy = windKmh >= 24.0;
        boolean isHighUv = uvIndex >= 5.0;

        boolean wearShorts = perceivedUtciC >= cfg.shortsTempC;
        String bottoms = wearShorts ? "Shorts" : "Long Pants";
        if (!wearShorts && perceivedUtciC <= cfg.heavyJacketTempC - 6.0) {
            bottoms = "Insulated / Lined Pants";
        }

        String tops;
        boolean isActive = "active".equals(cfg.activityProfile);

        if (perceivedUtciC <= cfg.heavyJacketTempC) {
            tops = isRaining
                ? "Sweater & Insulated Waterproof Coat"
                : "Sweater & Heavy Winter Coat";
        } else if (perceivedUtciC <= cfg.jacketTempC) {
            if (isRaining) {
                tops = isActive ? "Long Sleeve & Rain Shell" : "Sweater & Rain Jacket";
            } else if (isWindy || isActive) {
                tops = isActive ? "Long Sleeve & Wind Shell" : "Sweater & Windbreaker";
            } else {
                tops = "Sweater & Light Jacket";
            }
        } else if (perceivedUtciC <= cfg.sweaterTempC) {
            if (isRaining) {
                tops = "T-Shirt & Rain Jacket";
            } else if (isWindy) {
                tops = "Long Sleeve & Light Wind Shell";
            } else {
                tops = isActive ? "Breathable Long-Sleeve Top" : "Sweater / Hoodie";
            }
        } else {
            if (isRaining) {
                tops = "T-Shirt & Light Rain Shell";
            } else {
                tops = isActive ? "Moisture-Wicking Tee" : "T-Shirt";
            }
        }

        List<String> accessories = new ArrayList<>();
        if (perceivedUtciC <= cfg.accessoriesTempC) {
            accessories.add("Warm Gloves");
            accessories.add("Beanie / Knit Hat");
            if (perceivedUtciC <= cfg.accessoriesTempC - 4.0) {
                accessories.add("Scarf or Neck Gaiter");
            }
        }
        if (isRaining) {
            accessories.add("Compact Umbrella");
        }
        if (isHighUv && !isRaining) {
            accessories.add("Sunglasses & SPF");
        }

        return new OutfitResult(
            tops,
            bottoms,
            accessories,
            perceivedUtciC,
            isRaining,
            isWindy,
            isHighUv
        );
    }

    /**
     * Builds the full day notification body with Morning/Afternoon/Evening phase layering
     * advice matching src/lib/utils/recommendation.ts#getRecommendation in 'day' mode.
     */
    public static String buildDaySummary(
        OutfitResult baseOutfit,
        int[] hours,
        double[] utcis,
        int[] precipProbs,
        double[] winds,
        double[] uvs,
        boolean[] isDays,
        boolean isMetric,
        OutfitConfig cfg
    ) {
        List<PhaseSummary> phases = new ArrayList<>();
        String[] phaseLabels = new String[] { "Morning", "Afternoon", "Evening" };
        int[] minHours = new int[] { 6, 12, 18 };
        int[] maxHours = new int[] { 11, 17, 23 };

        int len = hours != null ? hours.length : 0;
        for (int p = 0; p < 3; p++) {
            double utciSum = 0.0;
            int count = 0;
            int maxPrecip = 0;
            double maxWind = 0.0;
            double maxUv = 0.0;

            for (int i = 0; i < len; i++) {
                int h = hours[i];
                if (h < minHours[p] || h > maxHours[p]) continue;
                utciSum += utcis[i];
                count++;
                maxPrecip = Math.max(maxPrecip, precipProbs[i]);
                maxWind = Math.max(maxWind, winds[i]);
                if (isDays[i]) {
                    maxUv = Math.max(maxUv, uvs[i]);
                }
            }

            if (count > 0) {
                double avgUtci = utciSum / count;
                OutfitResult phaseOutfit = evaluateOutfit(avgUtci, maxPrecip, maxWind, maxUv, cfg);
                phases.add(
                    new PhaseSummary(
                        phaseLabels[p],
                        phaseOutfit.perceivedUtciC,
                        phaseOutfit.tops,
                        phaseOutfit.isRaining
                    )
                );
            }
        }

        String layeringAdvice = null;
        if (phases.size() >= 2) {
            PhaseSummary warmest = phases.get(0);
            PhaseSummary coolest = phases.get(0);
            Set<String> distinctTops = new HashSet<>();
            for (PhaseSummary phase : phases) {
                if (phase.perceivedUtciC > warmest.perceivedUtciC) warmest = phase;
                if (phase.perceivedUtciC < coolest.perceivedUtciC) coolest = phase;
                distinctTops.add(phase.tops);
            }

            double swingC = Math.abs(warmest.perceivedUtciC - coolest.perceivedUtciC);
            if (distinctTops.size() > 1 || swingC >= 6.0) {
                String coolStr = formatTempFromCelsius(coolest.perceivedUtciC, isMetric);
                String warmStr = formatTempFromCelsius(warmest.perceivedUtciC, isMetric);
                String deltaStr = formatTempDeltaFromCelsius(swingC, isMetric);
                String rangeDesc = coolStr.equals(warmStr)
                    ? ("around " + coolStr)
                    : (coolStr + " to " + warmStr);
                String warmestLower = warmest.tops.toLowerCase(Locale.US);
                boolean warmestIsHeavyCoat =
                    warmestLower.contains("heavy winter coat") ||
                    warmestLower.contains("insulated waterproof coat");

                if (!coolest.tops.equals(warmest.tops) && !warmest.isRaining && !warmestIsHeavyCoat && swingC >= 3.0) {
                    layeringAdvice =
                        "Feels " +
                        coolStr +
                        " (" +
                        coolest.label.toLowerCase(Locale.US) +
                        ") to " +
                        warmStr +
                        " (" +
                        warmest.label.toLowerCase(Locale.US) +
                        ") — layer so you can shed to " +
                        warmestLower +
                        ".";
                } else if (!coolest.tops.equals(warmest.tops) && warmest.isRaining) {
                    layeringAdvice =
                        "Feels " +
                        rangeDesc +
                        " — dress in adaptable layers and pack rain gear for " +
                        warmest.label.toLowerCase(Locale.US) +
                        ".";
                } else if (coolest.isRaining && !warmest.isRaining) {
                    layeringAdvice =
                        "Showers likely in the " +
                        coolest.label.toLowerCase(Locale.US) +
                        " (" +
                        rangeDesc +
                        ") — bring waterproof protection early.";
                } else if (distinctTops.size() > 1) {
                    layeringAdvice =
                        "Conditions shift across the window (" +
                        rangeDesc +
                        ") — keep a packable outer layer ready.";
                } else {
                    layeringAdvice =
                        "Feels " +
                        coolStr +
                        " (" +
                        coolest.label.toLowerCase(Locale.US) +
                        ") to " +
                        warmStr +
                        " (" +
                        warmest.label.toLowerCase(Locale.US) +
                        ") — a " +
                        deltaStr +
                        " swing; keep layers adjustable.";
                }
            }
        }

        StringBuilder body = new StringBuilder();
        body.append(baseOutfit.tops)
            .append(" with ")
            .append(baseOutfit.bottoms.toLowerCase(Locale.US))
            .append(".");
        if (layeringAdvice != null) {
            body.append(" ").append(layeringAdvice);
        } else if (!baseOutfit.accessories.isEmpty()) {
            body.append(" Bring: ")
                .append(String.join(", ", baseOutfit.accessories))
                .append(".");
        }
        return body.toString();
    }

    /**
     * Pure delay calculation for the next uncovered morning worker run (coveredUntilDate + 1 day,
     * or next local occurrence of notificationTime).
     */
    public static long computeNextUncoveredDelayMs(
        String notificationTime,
        String coveredUntilDate,
        long nowMillis,
        TimeZone tz
    ) {
        int hour = 7;
        int minute = 0;
        if (notificationTime != null) {
            try {
                String[] parts = notificationTime.split(":");
                if (parts.length == 2) {
                    hour = Math.max(0, Math.min(23, Integer.parseInt(parts[0].trim())));
                    minute = Math.max(0, Math.min(59, Integer.parseInt(parts[1].trim())));
                }
            } catch (NumberFormatException ignored) {
                // Keep 07:00 default
            }
        }

        TimeZone safeTz = tz != null ? tz : TimeZone.getDefault();
        Calendar now = Calendar.getInstance(safeTz);
        now.setTimeInMillis(nowMillis);

        Calendar target = Calendar.getInstance(safeTz);
        target.setTimeInMillis(nowMillis);
        target.set(Calendar.HOUR_OF_DAY, hour);
        target.set(Calendar.MINUTE, minute);
        target.set(Calendar.SECOND, 0);
        target.set(Calendar.MILLISECOND, 0);

        if (coveredUntilDate != null && !coveredUntilDate.isEmpty()) {
            try {
                SimpleDateFormat isoDay = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
                isoDay.setTimeZone(safeTz);
                isoDay.setLenient(false);
                Date parsed = isoDay.parse(coveredUntilDate);
                if (parsed != null) {
                    Calendar afterCovered = Calendar.getInstance(safeTz);
                    afterCovered.setTime(parsed);
                    afterCovered.add(Calendar.DAY_OF_YEAR, 1);
                    afterCovered.set(Calendar.HOUR_OF_DAY, hour);
                    afterCovered.set(Calendar.MINUTE, minute);
                    afterCovered.set(Calendar.SECOND, 0);
                    afterCovered.set(Calendar.MILLISECOND, 0);
                    if (afterCovered.after(now)) {
                        target = afterCovered;
                    }
                }
            } catch (ParseException ignored) {
                // Fall back to next morning occurrence
            }
        }

        if (!target.after(now)) {
            target.add(Calendar.DAY_OF_YEAR, 1);
        }

        return Math.max(60_000L, target.getTimeInMillis() - nowMillis);
    }
}
