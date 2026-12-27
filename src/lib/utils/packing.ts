import type { WeatherData } from './weather';
import { getRecommendation, type RecommendationPreferences } from './recommendation';
import { buildDayWeatherSlice, diffCalendarDays } from './schedule';
import { round1 } from './utci';

export type PackingCategory = 'tops' | 'outerwear' | 'bottoms' | 'footwear' | 'accessories';

export interface PackingItem {
	id: string;
	category: PackingCategory;
	label: string;
	quantity: number;
	reason: string;
}

export interface TripPackingPlan {
	startDate: string;
	endDate: string;
	dayCount: number;
	tempMinC: number;
	tempMaxC: number;
	utciMinC: number;
	utciMaxC: number;
	rainyDays: number;
	snowyDays: number;
	windyDays: number;
	highUvDays: number;
	items: PackingItem[];
}

export const PACKING_CATEGORY_LABELS: Record<PackingCategory, string> = {
	tops: 'Base & Mid-Layers',
	outerwear: 'Outerwear',
	bottoms: 'Bottoms',
	footwear: 'Footwear',
	accessories: 'Rain, Sun & Cold Gear'
};

/**
 * Generates a consolidated, weather-driven packing list across any date range
 * within the 14-day Open-Meteo forecast window.
 */
export function generatePackingList(
	weather: WeatherData,
	prefs: RecommendationPreferences,
	startDate: string,
	endDate: string,
	windowRange?: { startHour: number; endHour: number } | null
): TripPackingPlan | null {
	const selectedDays = weather.dailyDays.filter(
		(d) => diffCalendarDays(startDate, d.date) >= 0 && diffCalendarDays(d.date, endDate) >= 0
	);

	if (selectedDays.length === 0) return null;

	const dayCount = selectedDays.length;
	let tempMinC = Infinity;
	let tempMaxC = -Infinity;
	let utciMinC = Infinity;
	let utciMaxC = -Infinity;
	let rainyDays = 0;
	let snowyDays = 0;
	let windyDays = 0;
	let highUvDays = 0;

	const counts = {
		tshirts: 0,
		longSleeves: 0,
		sweaters: 0,
		lightJacket: 0,
		windShell: 0,
		rainShell: 0,
		hoodedWaterproof: 0,
		heavyCoat: 0,
		insulatedWaterproof: 0,
		shorts: 0,
		longPants: 0,
		insulatedPants: 0,
		waterResistantPants: 0,
		everydaySneakers: 0,
		breathableSandals: 0,
		waterproofShoes: 0,
		snowTractionBoots: 0,
		insulatedBoots: 0,
		umbrella: 0,
		sunglassesSpf: 0,
		glovesBeanie: 0,
		scarf: 0
	};

	for (const day of selectedDays) {
		tempMinC = Math.min(tempMinC, day.tempMin);
		tempMaxC = Math.max(tempMaxC, day.tempMax);
		utciMinC = Math.min(utciMinC, day.utciMin);
		utciMaxC = Math.max(utciMaxC, day.utciMax);

		const slice = buildDayWeatherSlice(weather, day.date, 8, windowRange);
		if (!slice) continue;
		const rec = getRecommendation(slice, prefs, undefined, 'day');

		if (rec.isRaining) rainyDays++;
		if (rec.isSnowing || rec.isFreezingPrecip) snowyDays++;
		if (rec.isWindy) windyDays++;
		if (rec.isHighUv && !rec.isRaining && !rec.isSnowing && !rec.isFreezingPrecip) highUvDays++;

		// Base layers
		if (/t-shirt|tee/i.test(rec.baseLayer)) counts.tshirts++;
		else if (/long.?sleeve/i.test(rec.baseLayer)) counts.longSleeves++;
		else counts.sweaters++;

		// Also inspect day phases so warm afternoons on layered mornings pack tees
		const hasWarmPhase = rec.phases.some((p) => /t-shirt|tee/i.test(p.tops));
		const hasSweaterPhase = rec.phases.some((p) => /sweater|hoodie/i.test(p.tops));
		if (hasWarmPhase && !/t-shirt|tee/i.test(rec.baseLayer)) counts.tshirts++;
		if (hasSweaterPhase && !/sweater/i.test(rec.baseLayer)) counts.sweaters++;

		// Outer layers
		if (/insulated waterproof/i.test(rec.outerLayer)) counts.insulatedWaterproof++;
		else if (/heavy winter coat/i.test(rec.outerLayer)) counts.heavyCoat++;
		else if (/hooded waterproof/i.test(rec.outerLayer)) counts.hoodedWaterproof++;
		else if (/rain shell/i.test(rec.outerLayer)) counts.rainShell++;
		else if (/wind/i.test(rec.outerLayer)) counts.windShell++;
		else if (/light jacket/i.test(rec.outerLayer)) counts.lightJacket++;

		// Bottoms
		if (rec.bottoms === 'Shorts') counts.shorts++;
		else if (rec.bottoms === 'Insulated / Lined Pants') counts.insulatedPants++;
		else if (rec.bottoms === 'Water-Resistant Pants') counts.waterResistantPants++;
		else counts.longPants++;

		// Footwear
		if (/traction|snow/i.test(rec.footwear)) counts.snowTractionBoots++;
		else if (/insulated boots/i.test(rec.footwear)) counts.insulatedBoots++;
		else if (/waterproof/i.test(rec.footwear)) counts.waterproofShoes++;
		else if (/sandals/i.test(rec.footwear)) counts.breathableSandals++;
		else counts.everydaySneakers++;

		// Accessories
		if (rec.accessories.includes('Compact Umbrella')) counts.umbrella++;
		if (rec.accessories.includes('Sunglasses & SPF')) counts.sunglassesSpf++;
		if (rec.accessories.includes('Warm Gloves')) counts.glovesBeanie++;
		if (rec.accessories.includes('Scarf or Neck Gaiter')) counts.scarf++;
	}

	const items: PackingItem[] = [];
	const push = (
		id: string,
		category: PackingCategory,
		label: string,
		quantity: number,
		reason: string
	) => {
		if (quantity > 0) items.push({ id, category, label, quantity, reason });
	};

	// Base & mid-layers (sensible travel quantities capped for multi-week trips)
	const baseTees = Math.min(7, Math.max(counts.tshirts, Math.ceil(dayCount * 0.6)));
	push(
		'base-tees',
		'tops',
		prefs.activityProfile === 'active' ? 'Moisture-Wicking Tees' : 'Breathable T-Shirts',
		baseTees,
		`Daily base layer across ${dayCount} ${dayCount === 1 ? 'day' : 'days'}`
	);

	if (counts.longSleeves > 0) {
		push(
			'long-sleeves',
			'tops',
			'Long-Sleeve Tops',
			Math.min(4, Math.max(1, Math.ceil(counts.longSleeves * 0.7))),
			`Needed on ${counts.longSleeves} breezy or active ${counts.longSleeves === 1 ? 'day' : 'days'}`
		);
	}
	if (counts.sweaters > 0) {
		push(
			'sweaters',
			'tops',
			'Sweaters / Warm Mid-Layers',
			Math.min(3, Math.max(1, Math.ceil(counts.sweaters / 2.5))),
			`Cool stretches across ${counts.sweaters} ${counts.sweaters === 1 ? 'day' : 'days'}`
		);
	}

	// Outerwear (pack 1 versatile piece per distinct climate need)
	if (counts.insulatedWaterproof > 0) {
		push(
			'insulated-waterproof-coat',
			'outerwear',
			'Insulated Waterproof Coat',
			1,
			`Cold wet or snowy weather (${counts.insulatedWaterproof}d)`
		);
	} else if (counts.heavyCoat > 0) {
		push('heavy-coat', 'outerwear', 'Heavy Winter Coat', 1, `Freezing conditions (${counts.heavyCoat}d)`);
	}

	if (counts.hoodedWaterproof > 0) {
		push(
			'hooded-shell',
			'outerwear',
			'Hooded Waterproof Shell',
			1,
			`Heavy or gusty rain (${counts.hoodedWaterproof}d)`
		);
	} else if (counts.rainShell > 0) {
		push('rain-shell', 'outerwear', 'Packable Rain Jacket', 1, `Rain expected (${rainyDays}d)`);
	}

	if (counts.windShell > 0 && counts.hoodedWaterproof === 0 && counts.rainShell === 0) {
		push('wind-shell', 'outerwear', 'Windbreaker / Wind Shell', 1, `Windy days (${windyDays}d)`);
	} else if (counts.lightJacket > 0 && counts.heavyCoat === 0 && counts.insulatedWaterproof === 0) {
		push('light-jacket', 'outerwear', 'Light Jacket', 1, `Chilly mornings or evenings (${counts.lightJacket}d)`);
	}

	// Bottoms
	if (counts.shorts > 0) {
		push(
			'shorts',
			'bottoms',
			'Shorts',
			Math.min(4, Math.max(1, Math.ceil(counts.shorts / 2))),
			`Warm enough on ${counts.shorts} ${counts.shorts === 1 ? 'day' : 'days'}`
		);
	}
	if (counts.longPants > 0 || (counts.shorts === 0 && counts.insulatedPants === 0 && counts.waterResistantPants === 0)) {
		push(
			'long-pants',
			'bottoms',
			'Long Pants / Trousers',
			Math.min(4, Math.max(1, Math.ceil(Math.max(1, counts.longPants) / 2.5))),
			`Versatile everyday bottoms`
		);
	}
	if (counts.waterResistantPants > 0) {
		push(
			'water-resistant-pants',
			'bottoms',
			'Water-Resistant Pants',
			1,
			`Heavy rain forecast (${counts.waterResistantPants}d)`
		);
	}
	if (counts.insulatedPants > 0) {
		push(
			'insulated-pants',
			'bottoms',
			'Insulated / Thermal Lined Pants',
			Math.min(2, Math.max(1, Math.ceil(counts.insulatedPants / 3))),
			`Sub-zero or snowy conditions (${counts.insulatedPants}d)`
		);
	}

	// Footwear
	if (counts.snowTractionBoots > 0) {
		push(
			'snow-boots',
			'footwear',
			'Waterproof Snow / Traction Boots',
			1,
			`Snow or ice on ${snowyDays} ${snowyDays === 1 ? 'day' : 'days'}`
		);
	} else if (counts.insulatedBoots > 0) {
		push('insulated-boots', 'footwear', 'Insulated Boots & Warm Socks', 1, 'Freezing temperatures');
	} else if (counts.waterproofShoes > 0) {
		push('waterproof-shoes', 'footwear', 'Waterproof Shoes or Boots', 1, `Rain expected (${rainyDays}d)`);
	}

	if (counts.everydaySneakers > 0 || (counts.snowTractionBoots === 0 && counts.insulatedBoots === 0 && counts.waterproofShoes === 0)) {
		push(
			'sneakers',
			'footwear',
			prefs.activityProfile === 'active' ? 'Breathable Running Shoes' : 'Everyday Sneakers',
			1,
			'Dry walking & travel days'
		);
	}
	if (counts.breathableSandals > 0) {
		push('sandals', 'footwear', 'Light Breathable Sneakers or Sandals', 1, 'Hot days in forecast');
	}

	// Accessories
	if (counts.umbrella > 0) {
		push('umbrella', 'accessories', 'Compact Umbrella', 1, `Rain showers (${counts.umbrella}d)`);
	}
	if (counts.sunglassesSpf > 0) {
		push('sunglasses-spf', 'accessories', 'Sunglasses & Sunscreen (SPF)', 1, `High UV on ${highUvDays}d`);
	}
	if (counts.glovesBeanie > 0) {
		push('gloves-beanie', 'accessories', 'Warm Gloves & Beanie', 1, `Below accessories threshold (${counts.glovesBeanie}d)`);
	}
	if (counts.scarf > 0) {
		push('scarf', 'accessories', 'Scarf or Neck Gaiter', 1, 'Deep winter chill');
	}

	return {
		startDate,
		endDate,
		dayCount,
		tempMinC: round1(tempMinC),
		tempMaxC: round1(tempMaxC),
		utciMinC: round1(utciMinC),
		utciMaxC: round1(utciMaxC),
		rainyDays,
		snowyDays,
		windyDays,
		highUvDays,
		items
	};
}

export function formatPackingListAsText(plan: TripPackingPlan, cityName: string): string {
	const lines: string[] = [
		`WearCast Packing List — ${cityName} (${plan.startDate} to ${plan.endDate}, ${plan.dayCount} days)`
	];
	const categories: PackingCategory[] = ['tops', 'outerwear', 'bottoms', 'footwear', 'accessories'];
	for (const cat of categories) {
		const catItems = plan.items.filter((i) => i.category === cat);
		if (catItems.length === 0) continue;
		lines.push('', `${PACKING_CATEGORY_LABELS[cat]}:`);
		for (const item of catItems) {
			lines.push(`- [ ] ${item.quantity}x ${item.label} (${item.reason})`);
		}
	}
	return lines.join('\n');
}
