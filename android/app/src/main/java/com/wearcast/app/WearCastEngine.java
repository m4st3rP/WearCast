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
 * mirroring src/lib/utils/utci.ts, src/lib/utils/recommendation.ts, and src/lib/utils/schedule.ts.
 * Kept free of Android framework imports so it can be verified directly against shared golden
 * vectors with plain JVM JUnit tests.
 */
public final class WearCastEngine {

    public static final double UMBRELLA_UNSAFE_WIND_KMH = 35.0;
    public static final double HEAVY_PRECIP_MM_PER_HOUR = 4.0;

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
        public final String footwear;
        public final List<String> accessories;
        public final double perceivedUtciC;
        public final boolean isRaining;
        public final boolean isSnowing;
        public final boolean isFreezingPrecip;
        public final boolean isHeavyPrecip;
        public final boolean isWindy;
        public final boolean isUmbrellaUnsafeWind;
        public final boolean isHighUv;
        public final String precipKind;

        public OutfitResult(
            String tops,
            String bottoms,
            List<String> accessories,
            double perceivedUtciC,
            boolean isRaining,
            boolean isWindy,
            boolean isHighUv
        ) {
            this(
                tops,
                bottoms,
                "Everyday Sneakers",
                accessories,
                perceivedUtciC,
                isRaining,
                false,
                false,
                false,
                isWindy,
                false,
                isHighUv,
                isRaining ? "rain" : "none"
            );
        }

        public OutfitResult(
            String tops,
            String bottoms,
            String footwear,
            List<String> accessories,
            double perceivedUtciC,
            boolean isRaining,
            boolean isSnowing,
            boolean isFreezingPrecip,
            boolean isHeavyPrecip,
            boolean isWindy,
            boolean isUmbrellaUnsafeWind,
            boolean isHighUv,
            String precipKind
        ) {
            this.tops = tops;
            this.bottoms = bottoms;
            this.footwear = footwear;
            this.accessories = accessories;
            this.perceivedUtciC = perceivedUtciC;
            this.isRaining = isRaining;
            this.isSnowing = isSnowing;
            this.isFreezingPrecip = isFreezingPrecip;
            this.isHeavyPrecip = isHeavyPrecip;
            this.isWindy = isWindy;
            this.isUmbrellaUnsafeWind = isUmbrellaUnsafeWind;
            this.isHighUv = isHighUv;
            this.precipKind = precipKind;
        }
    }

    private static final class PhaseSummary {
        final String label;
        final double perceivedUtciC;
        final String tops;
        final boolean isRaining;
        final boolean isSnowing;

        PhaseSummary(
            String label,
            double perceivedUtciC,
            String tops,
            boolean isRaining,
            boolean isSnowing
        ) {
            this.label = label;
            this.perceivedUtciC = perceivedUtciC;
            this.tops = tops;
            this.isRaining = isRaining;
            this.isSnowing = isSnowing;
        }
    }

    private static double round1(double n) {
        return Math.round(n * 10.0) / 10.0;
    }

    private static double smoothPositive(double x, double smoothness) {
        return 0.5 * (x + Math.sqrt(x * x + smoothness));
    }

    public static String formatTempFromCelsius(double tempC, boolean isMetric) {
        double value = isMetric ? tempC : (tempC * 9.0 / 5.0 + 32.0);
        return Math.round(value) + (isMetric ? "°C" : "°F");
    }

    private static String formatTempDeltaFromCelsius(double deltaC, boolean isMetric) {
        double scaled = isMetric ? Math.abs(deltaC) : Math.abs(deltaC) * (9.0 / 5.0);
        long rounded = Math.max(1L, Math.round(scaled));
        return rounded + (isMetric ? "°C" : "°F");
    }

    /**
     * Mirror of src/lib/utils/utci.ts#classifyPrecipKind.
     */
    public static String classifyPrecipKind(int weatherCode) {
        if (weatherCode == 56 || weatherCode == 57 || weatherCode == 66 || weatherCode == 67) {
            return "freezing";
        }
        if ((weatherCode >= 71 && weatherCode <= 77) || weatherCode == 85 || weatherCode == 86) {
            return "snow";
        }
        if (
            (weatherCode >= 51 && weatherCode <= 65) ||
            (weatherCode >= 80 && weatherCode <= 82) ||
            weatherCode >= 95
        ) {
            return "rain";
        }
        return "none";
    }

    /**
     * Mirror of isHeavyPrecip flags in src/lib/utils/utci.ts#getWeatherCodeInfo.
     */
    public static boolean isHeavyPrecipCode(int weatherCode) {
        return (
            weatherCode == 65 ||
            weatherCode == 67 ||
            weatherCode == 75 ||
            weatherCode == 82 ||
            weatherCode == 86 ||
            weatherCode >= 95
        );
    }

    /**
     * Mirror of src/lib/utils/recommendation.ts#resolveDominantPrecipKind.
     */
    public static String resolveDominantPrecipKind(int[] weatherCodes) {
        if (weatherCodes == null || weatherCodes.length == 0) return "none";
        String dominant = "none";
        for (int code : weatherCodes) {
            String kind = classifyPrecipKind(code);
            if ("freezing".equals(kind)) return "freezing";
            if ("snow".equals(kind)) {
                dominant = "snow";
            } else if ("rain".equals(kind) && "none".equals(dominant)) {
                dominant = "rain";
            }
        }
        return dominant;
    }

    /**
     * Human-readable weather condition label for the Home Screen Widget.
     */
    public static String getConditionLabel(int code) {
        if (code == 0) return "Clear Sky";
        if (code <= 2) return "Partly Cloudy";
        if (code == 3) return "Overcast";
        if (code == 45 || code == 48) return "Foggy";
        if (code == 56 || code == 57) return "Freezing Drizzle";
        if (code >= 51 && code <= 55) return "Drizzle";
        if (code == 66 || code == 67) return "Freezing Rain";
        if (code == 65) return "Heavy Rain";
        if (code >= 61 && code <= 63) return "Rain";
        if (code == 75) return "Heavy Snow";
        if (code >= 71 && code <= 77) return "Snowfall";
        if (code == 82) return "Heavy Showers";
        if (code >= 80 && code <= 81) return "Rain Showers";
        if (code == 85 || code == 86) return "Snow Showers";
        if (code >= 95) return "Thunderstorm";
        return "Cloudy";
    }

    /**
     * Resolves out-of-house [startHour, endHour] from schedulePreset/custom hours matching
     * src/lib/utils/preferences-model.ts#resolveScheduleWindow.
     */
    public static int[] resolveScheduleWindowHours(
        String schedulePreset,
        int customStart,
        int customEnd,
        int fallbackStartHour
    ) {
        String preset = schedulePreset != null ? schedulePreset : "now";
        if ("commute".equals(preset)) {
            return new int[] { 7, 19 };
        }
        if ("workday".equals(preset)) {
            return new int[] { 8, 18 };
        }
        if ("evening".equals(preset)) {
            return new int[] { 17, 23 };
        }
        if ("custom".equals(preset)) {
            int start = Math.max(0, Math.min(22, customStart));
            int end = Math.max(start + 1, Math.min(23, customEnd));
            return new int[] { start, end };
        }
        int start = Math.min(20, Math.max(6, fallbackStartHour));
        return new int[] { start, 22 };
    }

    /**
     * Exact mirror of src/lib/utils/schedule.ts#notificationIdForDate (YYYYMMDD int)
     * so daily fresh WorkManager notifications replace that day's offline fallback alarm.
     */
    public static int notificationIdForDate(String yyyyMmDd) {
        if (yyyyMmDd != null && yyyyMmDd.length() >= 10) {
            try {
                int y = Integer.parseInt(yyyyMmDd.substring(0, 4));
                int m = Integer.parseInt(yyyyMmDd.substring(5, 7));
                int d = Integer.parseInt(yyyyMmDd.substring(8, 10));
                return y * 10000 + m * 100 + d;
            } catch (NumberFormatException ignored) {
                // Fall back below
            }
        }
        return 7001;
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
     * Backward-compatible 5-arg overload delegating to the full precipitation-aware engine.
     */
    public static OutfitResult evaluateOutfit(
        double utciC,
        int precipProb,
        double windKmh,
        double uvIndex,
        OutfitConfig cfg
    ) {
        return evaluateOutfit(utciC, precipProb, windKmh, uvIndex, -1, 0.0, null, cfg);
    }

    /**
     * Exact mirror of src/lib/utils/recommendation.ts#getPointRecommendation.
     */
    public static OutfitResult evaluateOutfit(
        double utciC,
        int precipProb,
        double windKmh,
        double uvIndex,
        int weatherCode,
        double precipMm,
        String precipKindOverride,
        OutfitConfig cfg
    ) {
        double metabolicShift = "active".equals(cfg.activityProfile)
            ? 5.5
            : "commute".equals(cfg.activityProfile) ? 2.0 : 0.0;
        double perceivedUtciC = round1(utciC - cfg.sensitivityC + metabolicShift);

        String codePrecipKind =
            (precipKindOverride != null && !precipKindOverride.isEmpty())
                ? precipKindOverride
                : (weatherCode >= 0 ? classifyPrecipKind(weatherCode) : "none");

        boolean hasMeaningfulPrecip =
            precipProb >= cfg.umbrellaProb ||
            precipMm >= 0.4 ||
            !"none".equals(codePrecipKind);

        boolean isFreezingPrecip = hasMeaningfulPrecip && "freezing".equals(codePrecipKind);
        boolean isSnowing = hasMeaningfulPrecip && "snow".equals(codePrecipKind);
        boolean isLiquidRain = hasMeaningfulPrecip && !isSnowing && !isFreezingPrecip;
        boolean isPrecip = isLiquidRain || isSnowing || isFreezingPrecip;
        boolean isHeavyPrecip =
            isPrecip &&
            (precipMm >= HEAVY_PRECIP_MM_PER_HOUR ||
                (weatherCode >= 0 && isHeavyPrecipCode(weatherCode)));

        boolean isWindy = windKmh >= 24.0;
        boolean isUmbrellaUnsafeWind = windKmh >= UMBRELLA_UNSAFE_WIND_KMH;
        boolean isHighUv = uvIndex >= 5.0;

        boolean wearShorts = perceivedUtciC >= cfg.shortsTempC && !isSnowing && !isFreezingPrecip;
        String bottoms = wearShorts ? "Shorts" : "Long Pants";
        if (
            !wearShorts &&
            (perceivedUtciC <= cfg.heavyJacketTempC - 6.0 || (isSnowing && perceivedUtciC <= 0.0))
        ) {
            bottoms = "Insulated / Lined Pants";
        } else if (!wearShorts && isHeavyPrecip && isLiquidRain) {
            bottoms = "Water-Resistant Pants";
        }

        String tops;
        boolean isActive = "active".equals(cfg.activityProfile);
        boolean needsHoodedShell = isPrecip && (isUmbrellaUnsafeWind || isHeavyPrecip);

        if (perceivedUtciC <= cfg.heavyJacketTempC || isSnowing || isFreezingPrecip) {
            if (perceivedUtciC <= cfg.heavyJacketTempC) {
                tops = isPrecip
                    ? "Sweater & Insulated Waterproof Coat"
                    : "Sweater & Heavy Winter Coat";
            } else {
                tops = "Sweater & Insulated Waterproof Coat";
            }
        } else if (perceivedUtciC <= cfg.jacketTempC) {
            if (isPrecip) {
                if (needsHoodedShell) {
                    tops = isActive
                        ? "Long Sleeve & Hooded Waterproof Shell"
                        : "Sweater & Hooded Waterproof Shell";
                } else {
                    tops = isActive ? "Long Sleeve & Rain Shell" : "Sweater & Rain Jacket";
                }
            } else if (isWindy || isActive) {
                tops = isActive ? "Long Sleeve & Wind Shell" : "Sweater & Windbreaker";
            } else {
                tops = "Sweater & Light Jacket";
            }
        } else if (perceivedUtciC <= cfg.sweaterTempC) {
            if (isPrecip) {
                tops = needsHoodedShell
                    ? "T-Shirt & Hooded Waterproof Shell"
                    : "T-Shirt & Rain Jacket";
            } else if (isWindy) {
                tops = "Long Sleeve & Light Wind Shell";
            } else {
                tops = isActive ? "Breathable Long-Sleeve Top" : "Sweater / Hoodie";
            }
        } else {
            if (isPrecip) {
                tops = needsHoodedShell
                    ? "T-Shirt & Hooded Waterproof Shell"
                    : "T-Shirt & Light Rain Shell";
            } else {
                tops = isActive ? "Moisture-Wicking Tee" : "T-Shirt";
            }
        }

        String footwear = "Everyday Sneakers";
        if (isFreezingPrecip) {
            footwear = "High-Traction Waterproof Boots";
        } else if (isSnowing) {
            footwear = "Waterproof Snow / Traction Boots";
        } else if (perceivedUtciC <= cfg.heavyJacketTempC - 2.0) {
            footwear = "Insulated Boots & Warm Socks";
        } else if (isHeavyPrecip) {
            footwear = "Waterproof Boots";
        } else if (isLiquidRain) {
            footwear = "Waterproof Shoes or Boots";
        } else if (isActive) {
            footwear = "Breathable Running Shoes";
        } else if (perceivedUtciC >= cfg.shortsTempC + 5.0) {
            footwear = "Light Breathable Sneakers or Sandals";
        }

        List<String> accessories = new ArrayList<>();
        if (perceivedUtciC <= cfg.accessoriesTempC || isSnowing || isFreezingPrecip) {
            accessories.add("Warm Gloves");
            accessories.add("Beanie / Knit Hat");
            if (perceivedUtciC <= cfg.accessoriesTempC - 4.0) {
                accessories.add("Scarf or Neck Gaiter");
            }
        }
        if (isLiquidRain && !isUmbrellaUnsafeWind) {
            accessories.add("Compact Umbrella");
        }
        if (isHighUv && !isPrecip) {
            accessories.add("Sunglasses & SPF");
        }

        String resolvedKind = isFreezingPrecip
            ? "freezing"
            : isSnowing ? "snow" : isLiquidRain ? "rain" : "none";

        return new OutfitResult(
            tops,
            bottoms,
            footwear,
            accessories,
            perceivedUtciC,
            isLiquidRain,
            isSnowing,
            isFreezingPrecip,
            isHeavyPrecip,
            isWindy,
            isUmbrellaUnsafeWind,
            isHighUv,
            resolvedKind
        );
    }

    /**
     * Backward-compatible 9-arg overload delegating to precipitation-aware buildDaySummary.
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
        return buildDaySummary(
            baseOutfit,
            hours,
            utcis,
            precipProbs,
            winds,
            uvs,
            isDays,
            null,
            null,
            isMetric,
            cfg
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
        int[] weatherCodes,
        double[] precipMms,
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
            double maxPrecipMm = 0.0;
            double maxWind = 0.0;
            double maxUv = 0.0;
            List<Integer> phaseCodes = new ArrayList<>();

            for (int i = 0; i < len; i++) {
                int h = hours[i];
                if (h < minHours[p] || h > maxHours[p]) continue;
                utciSum += utcis[i];
                count++;
                maxPrecip = Math.max(maxPrecip, precipProbs[i]);
                if (precipMms != null && i < precipMms.length) {
                    maxPrecipMm = Math.max(maxPrecipMm, precipMms[i]);
                }
                maxWind = Math.max(maxWind, winds[i]);
                if (isDays[i]) {
                    maxUv = Math.max(maxUv, uvs[i]);
                }
                if (weatherCodes != null && i < weatherCodes.length) {
                    phaseCodes.add(weatherCodes[i]);
                }
            }

            if (count > 0) {
                double avgUtci = utciSum / count;
                int[] codeArr = new int[phaseCodes.size()];
                for (int c = 0; c < phaseCodes.size(); c++) codeArr[c] = phaseCodes.get(c);
                String dominantKind = resolveDominantPrecipKind(codeArr);
                OutfitResult phaseOutfit = evaluateOutfit(
                    avgUtci,
                    maxPrecip,
                    maxWind,
                    maxUv,
                    -1,
                    maxPrecipMm,
                    "none".equals(dominantKind) ? null : dominantKind,
                    cfg
                );
                phases.add(
                    new PhaseSummary(
                        phaseLabels[p],
                        phaseOutfit.perceivedUtciC,
                        phaseOutfit.tops,
                        phaseOutfit.isRaining,
                        phaseOutfit.isSnowing || phaseOutfit.isFreezingPrecip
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

                if (
                    !coolest.tops.equals(warmest.tops) &&
                    !warmest.isRaining &&
                    !warmest.isSnowing &&
                    !warmestIsHeavyCoat &&
                    swingC >= 3.0
                ) {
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
                } else if (!coolest.tops.equals(warmest.tops) && (warmest.isRaining || warmest.isSnowing)) {
                    layeringAdvice =
                        "Feels " +
                        rangeDesc +
                        " — dress in adaptable layers and pack " +
                        (warmest.isSnowing ? "winter waterproof gear" : "rain gear") +
                        " for " +
                        warmest.label.toLowerCase(Locale.US) +
                        ".";
                } else if ((coolest.isRaining || coolest.isSnowing) && !warmest.isRaining && !warmest.isSnowing) {
                    layeringAdvice =
                        (coolest.isSnowing ? "Snow" : "Showers") +
                        " likely in the " +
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
     * Pure delay calculation for the next daily morning occurrence of notificationTime
     * (at least 60 seconds in the future) so DailyWeatherWorker refreshes live weather
     * every morning before posting and updating the Home Screen Widget.
     */
    public static long computeNextDailyDelayMs(
        String notificationTime,
        long nowMillis,
        TimeZone tz
    ) {
        return computeNextUncoveredDelayMs(notificationTime, "", nowMillis, tz);
    }

    /**
     * Pure delay calculation for the next uncovered morning worker run (coveredUntilDate + 1 day,
     * or next local occurrence of notificationTime when coveredUntilDate is empty).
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
