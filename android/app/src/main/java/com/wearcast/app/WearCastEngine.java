package com.wearcast.app;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Pure Java thermal and outfit recommendation engine mirroring src/lib/utils/utci.ts
 * and src/lib/utils/recommendation.ts. Kept free of Android framework imports so it
 * can be verified directly against shared golden vectors with plain JVM JUnit tests.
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

    private static double round1(double n) {
        return Math.round(n * 10.0) / 10.0;
    }

    private static double smoothPositive(double x, double smoothness) {
        return 0.5 * (x + Math.sqrt(x * x + smoothness));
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
}
