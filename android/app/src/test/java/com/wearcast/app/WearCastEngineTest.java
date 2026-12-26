package com.wearcast.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/**
 * JVM unit tests verifying WearCastEngine parity with src/lib/utils/golden-vectors.json,
 * src/lib/utils/utci.ts, and src/lib/utils/recommendation.ts.
 */
public class WearCastEngineTest {

    private WearCastEngine.OutfitConfig defaultConfig(String activity, double sensitivity) {
        return new WearCastEngine.OutfitConfig(22, 19, 14, 4, 0, 40, sensitivity, activity);
    }

    @Test
    public void utciMatchesGoldenVectorsAndContinuity() {
        double freezingWindy = WearCastEngine.calculateUtciCelsius(-10, 60, 36, 0);
        assertTrue("freezing_windy_night=" + freezingWindy, freezingWindy >= -27.5 && freezingWindy <= -24.0);

        double mildShade = WearCastEngine.calculateUtciCelsius(14, 50, 8, 0);
        assertTrue("mild_calm_shade=" + mildShade, mildShade >= 10.5 && mildShade <= 13.5);

        double mildSunny = WearCastEngine.calculateUtciCelsius(14, 50, 8, 650);
        assertTrue("mild_sunny_midday=" + mildSunny, mildSunny >= 14.5 && mildSunny <= 18.0);

        double hotHumid = WearCastEngine.calculateUtciCelsius(35, 80, 2, 700);
        assertTrue("hot_humid_sunny=" + hotHumid, hotHumid >= 43.0 && hotHumid <= 47.5);

        // Continuity checks around former discontinuity points (8, 24, 34°C)
        assertTrue(Math.abs(
            WearCastEngine.calculateUtciCelsius(23.99, 50, 36, 0) -
            WearCastEngine.calculateUtciCelsius(24.01, 50, 36, 0)
        ) < 0.2);
        assertTrue(Math.abs(
            WearCastEngine.calculateUtciCelsius(33.99, 50, 36, 0) -
            WearCastEngine.calculateUtciCelsius(34.01, 50, 36, 0)
        ) < 0.2);
    }

    @Test
    public void outfitMatchesGoldenVectors() {
        WearCastEngine.OutfitResult freezing = WearCastEngine.evaluateOutfit(
            -3, 10, 15, 1, defaultConfig("casual", 0)
        );
        assertEquals("Sweater & Heavy Winter Coat", freezing.tops);
        assertEquals("Insulated / Lined Pants", freezing.bottoms);
        assertTrue(freezing.accessories.contains("Warm Gloves"));

        WearCastEngine.OutfitResult coolWindy = WearCastEngine.evaluateOutfit(
            11, 10, 30, 2, defaultConfig("casual", 0)
        );
        assertEquals("Sweater & Windbreaker", coolWindy.tops);
        assertEquals("Long Pants", coolWindy.bottoms);

        WearCastEngine.OutfitResult coolRainyActive = WearCastEngine.evaluateOutfit(
            7, 75, 14, 1, defaultConfig("active", 0)
        );
        assertEquals("Long Sleeve & Rain Shell", coolRainyActive.tops);
        assertTrue(coolRainyActive.accessories.contains("Compact Umbrella"));

        WearCastEngine.OutfitResult warmDrySunny = WearCastEngine.evaluateOutfit(
            25, 5, 6, 7, defaultConfig("casual", 0)
        );
        assertEquals("T-Shirt", warmDrySunny.tops);
        assertEquals("Shorts", warmDrySunny.bottoms);
        assertTrue(warmDrySunny.accessories.contains("Sunglasses & SPF"));
    }

    @Test
    public void representativeDayUtciMatches35thPercentile() {
        double[] springDay = new double[] { 4.0, 8.0, 12.0, 16.0, 19.0, 20.0, 17.0, 13.0 };
        double rep = WearCastEngine.computeRepresentativeDayUtci(springDay);
        assertEquals(12.0, rep, 0.01);
    }
}
