<script lang="ts">
	import {
		preferences,
		toggleUnitSystem,
		resetPreferences,
		updateThreshold,
		type Preferences
	} from '$lib/stores/preferences';
	import { theme, type Theme } from '$lib/stores/theme';
	import {
		notificationStatus,
		openAndroidBatterySettings,
		scheduleDailyNotification,
		sendTestNotification
	} from '$lib/utils/notifications';
	import type { ActivityProfile } from '$lib/utils/recommendation';
	import Icons from '$lib/components/Icons.svelte';

	let testFeedback = $state<string | null>(null);
	let confirmReset = $state(false);

	const themeOptions: Theme[] = ['light', 'dark', 'system'];
	const activityOptions: Array<{ id: ActivityProfile; label: string }> = [
		{ id: 'casual', label: 'Casual' },
		{ id: 'commute', label: 'Commute' },
		{ id: 'active', label: 'Active' }
	];

	let unitSym = $derived($preferences.unitSystem === 'metric' ? '°C' : '°F');

	let sensitivityLabel = $derived.by(() => {
		const s = $preferences.sensitivity;
		if (s <= -2) return 'Runs very warm';
		if (s < 0) return 'Runs slightly warm';
		if (s === 0) return 'Neutral baseline';
		if (s < 2) return 'Feels slightly colder';
		return 'Feels cold easily';
	});

	let previewQueue = $derived($notificationStatus.upcoming.slice(0, 5));

	function updateUnit(target: Preferences['unitSystem']) {
		if ($preferences.unitSystem !== target) {
			toggleUnitSystem();
		}
	}

	async function handleTestNotification() {
		testFeedback = 'Sending test alert...';
		const res = await sendTestNotification();
		testFeedback = res.message;
	}

	async function handleReschedule() {
		testFeedback = 'Refreshing 14-day schedule...';
		await scheduleDailyNotification();
		testFeedback = `Schedule synced (${$notificationStatus.scheduledCount} alerts queued).`;
	}

	function handleResetConfirm() {
		resetPreferences();
		confirmReset = false;
		testFeedback = 'All clothing thresholds and sensitivity restored to defaults.';
	}

	function formatQueueDate(date: Date): string {
		return date.toLocaleDateString('en-US', {
			weekday: 'short',
			month: 'short',
			day: 'numeric'
		});
	}
</script>

<svelte:head>
	<title>Settings — WearCast</title>
</svelte:head>

<div class="mx-auto max-w-5xl space-y-6">
	<div>
		<p class="text-xs font-medium text-slate-500 dark:text-slate-400">
			Personal Calibration & Delivery
		</p>
		<h1 class="font-display mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
			Settings
		</h1>
	</div>

	<div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
		<!-- LEFT COLUMN: General & Notifications Reliability -->
		<div class="space-y-6 lg:col-span-6">
			<!-- General Preferences -->
			<section class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]">
				<h2 class="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
					General
				</h2>

				<div class="mt-5 space-y-5">
					<!-- Units -->
					<div class="flex flex-wrap items-center justify-between gap-3">
						<div>
							<span class="block text-sm font-medium text-slate-800 dark:text-slate-200">
								Units
							</span>
							<span class="text-xs text-slate-500 dark:text-slate-400">
								Temperature and wind speed scale
							</span>
						</div>
						<div class="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-[#0D1117]">
							<button
								type="button"
								aria-pressed={$preferences.unitSystem === 'metric'}
								onclick={() => updateUnit('metric')}
								class="min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors {$preferences.unitSystem ===
								'metric'
									? 'bg-white text-[#0F62FE] shadow-xs dark:bg-[#1E2632] dark:text-[#60A5FA]'
									: 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'}"
							>
								Metric (°C)
							</button>
							<button
								type="button"
								aria-pressed={$preferences.unitSystem === 'imperial'}
								onclick={() => updateUnit('imperial')}
								class="min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors {$preferences.unitSystem ===
								'imperial'
									? 'bg-white text-[#0F62FE] shadow-xs dark:bg-[#1E2632] dark:text-[#60A5FA]'
									: 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'}"
							>
								Imperial (°F)
							</button>
						</div>
					</div>

					<!-- Appearance -->
					<div class="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
						<span class="block text-sm font-medium text-slate-800 dark:text-slate-200">
							Appearance
						</span>
						<div class="grid grid-cols-3 gap-2">
							{#each themeOptions as t (t)}
								<button
									type="button"
									aria-pressed={$theme === t}
									onclick={() => ($theme = t)}
									class="min-h-[44px] rounded-xl border text-sm font-medium capitalize transition-colors {$theme === t
										? 'border-[#0F62FE] bg-[#0F62FE]/8 text-[#0F62FE] dark:border-[#60A5FA] dark:bg-[#60A5FA]/12 dark:text-[#60A5FA]'
										: 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-300 dark:hover:bg-slate-800'}"
								>
									{t}
								</button>
							{/each}
						</div>
					</div>

					<!-- Default Activity -->
					<div class="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
						<span class="block text-sm font-medium text-slate-800 dark:text-slate-200">
							Default Activity Profile
						</span>
						<div class="grid grid-cols-3 gap-2">
							{#each activityOptions as act (act.id)}
								<button
									type="button"
									aria-pressed={$preferences.activityProfile === act.id}
									onclick={() => ($preferences.activityProfile = act.id)}
									class="min-h-[44px] rounded-xl border text-sm font-medium transition-colors {$preferences.activityProfile ===
									act.id
										? 'border-[#0F62FE] bg-[#0F62FE]/8 text-[#0F62FE] dark:border-[#60A5FA] dark:bg-[#60A5FA]/12 dark:text-[#60A5FA]'
										: 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-300 dark:hover:bg-slate-800'}"
								>
									{act.label}
								</button>
							{/each}
						</div>
					</div>
				</div>
			</section>

			<!-- Daily Notifications & Android Reliability -->
			<section class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]">
				<div class="flex items-start justify-between gap-4">
					<div>
						<h2 class="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
							Daily Notifications
						</h2>
						<p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
							14-day forecast queue plus Android background WorkManager sync.
						</p>
					</div>
					<button
						type="button"
						role="switch"
						aria-checked={$preferences.notificationsEnabled}
						aria-label="Enable daily outfit recommendation notifications"
						onclick={() => {
							$preferences.notificationsEnabled = !$preferences.notificationsEnabled;
							scheduleDailyNotification();
						}}
						class="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors {$preferences.notificationsEnabled
							? 'bg-[#0F62FE] dark:bg-[#3B82F6]'
							: 'bg-slate-200 dark:bg-slate-700'}"
					>
						<span
							class="inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform {$preferences.notificationsEnabled
								? 'translate-x-6'
								: 'translate-x-1'}"
						></span>
					</button>
				</div>

				{#if $preferences.notificationsEnabled}
					<div class="mt-5 space-y-5">
						<div class="flex items-center justify-between gap-3">
							<label for="notif-time" class="text-sm font-medium text-slate-800 dark:text-slate-200">
								Morning Delivery Time
							</label>
							<input
								id="notif-time"
								type="time"
								bind:value={$preferences.notificationTime}
								onchange={scheduleDailyNotification}
								class="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-[#0F62FE] focus:outline-none dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100 dark:focus:border-[#60A5FA]"
							/>
						</div>

						<!-- Test & Sync Controls -->
						<div class="flex flex-wrap gap-2">
							<button
								type="button"
								onclick={handleTestNotification}
								class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
							>
								<Icons name="bell" size={15} />
								<span>Send Test Alert</span>
							</button>
							<button
								type="button"
								onclick={handleReschedule}
								class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"
							>
								<Icons name="refresh" size={15} />
								<span>Sync 14-Day Queue</span>
							</button>
							{#if $notificationStatus.platform === 'android'}
								<button
									type="button"
									onclick={openAndroidBatterySettings}
									class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"
								>
									<span>Battery Settings</span>
								</button>
							{/if}
						</div>

						{#if testFeedback}
							<p class="text-xs font-medium text-[#0F62FE] dark:text-[#60A5FA]" role="status">
								{testFeedback}
							</p>
						{/if}

						<!-- Android Reliability Architecture Summary -->
						<div class="space-y-2 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
							<p class="font-semibold text-slate-800 dark:text-slate-200">
								Android Long-Term Delivery Safeguards
							</p>
							<ul class="space-y-1.5 text-slate-600 dark:text-slate-400">
								<li class="flex justify-between gap-2">
									<span>Forecast Alarm Horizon</span>
									<span class="font-mono font-medium text-slate-900 tabular-nums dark:text-slate-200">
										{$notificationStatus.scheduledCount} alerts queued (up to 14 days)
									</span>
								</li>
								<li class="flex justify-between gap-2">
									<span>Day 15+ Background Refresh</span>
									<span class="font-medium text-slate-900 dark:text-slate-200">
										{$notificationStatus.platform === 'android'
											? $notificationStatus.backgroundWorkerActive
												? 'WorkManager Active'
												: 'Syncs on Android APK'
											: 'Enabled in Android APK'}
									</span>
								</li>
								<li class="flex justify-between gap-2">
									<span>Reboot & Doze Permissions</span>
									<span class="font-medium text-slate-900 dark:text-slate-200">
										Boot Restore + Exact Alarm
									</span>
								</li>
							</ul>
						</div>

						<!-- Upcoming Queue Preview -->
						{#if previewQueue.length > 0}
							<div class="space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
								<div class="flex items-center justify-between text-xs">
									<span class="font-semibold text-slate-800 dark:text-slate-200">
										Upcoming Scheduled Alerts
									</span>
									<span class="font-mono text-slate-400 tabular-nums">
										{$preferences.notificationTime} daily
									</span>
								</div>
								<ul class="divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
									{#each previewQueue as item (item.id)}
										<li class="px-3.5 py-2.5">
											<div class="flex items-center justify-between gap-2 text-xs">
												<span class="font-semibold text-slate-900 dark:text-slate-100">
													{item.title}
												</span>
												<span class="shrink-0 font-mono text-slate-400 tabular-nums">
													{formatQueueDate(item.scheduledAt)}
												</span>
											</div>
											<p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
												{item.body}
											</p>
										</li>
									{/each}
								</ul>
							</div>
						{/if}
					</div>
				{/if}
			</section>
		</div>

		<!-- RIGHT COLUMN: Thermal Sensitivity, UTCI Thresholds, CLO Values -->
		<div class="space-y-6 lg:col-span-6">
			<section class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]">
				<div class="flex items-start justify-between gap-3">
					<div>
						<h2 class="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
							Thermal Sensitivity
						</h2>
						<p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
							Positive offsets recommend warmer outfits; negative offsets recommend lighter layers.
						</p>
					</div>
					<span class="shrink-0 font-mono text-sm font-semibold text-[#0F62FE] tabular-nums dark:text-[#60A5FA]">
						{$preferences.sensitivity > 0 ? '+' : ''}{$preferences.sensitivity}°C
					</span>
				</div>

				<div class="mt-4 space-y-2">
					<label for="sensitivity" class="flex justify-between text-xs text-slate-500 dark:text-slate-400">
						<span>Runs Warm (-5°C)</span>
						<span class="font-medium text-slate-700 dark:text-slate-200">{sensitivityLabel}</span>
						<span>Feels Cold (+5°C)</span>
					</label>
					<input
						id="sensitivity"
						type="range"
						min="-5"
						max="5"
						step="0.5"
						bind:value={$preferences.sensitivity}
						class="w-full cursor-pointer"
					/>
				</div>

				<hr class="my-6 border-slate-100 dark:border-slate-800" />

				<div>
					<h2 class="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
						Clothing Thresholds (UTCI)
					</h2>
					<p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
						Felt temperatures where WearCast switches each clothing tier.
					</p>
				</div>

				<div class="mt-5 space-y-5">
					<div class="space-y-1.5">
						<label
							for="shorts"
							class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"
						>
							<span>Shorts Threshold</span>
							<span class="font-mono tabular-nums">{$preferences.shortsTemp}{unitSym}</span>
						</label>
						<input
							id="shorts"
							type="range"
							min={$preferences.unitSystem === 'metric' ? 10 : 50}
							max={$preferences.unitSystem === 'metric' ? 35 : 95}
							step="1"
							bind:value={$preferences.shortsTemp}
							class="w-full cursor-pointer"
						/>
					</div>

					<div class="space-y-1.5">
						<label
							for="sweater"
							class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"
						>
							<span>Sweater / Hoodie Threshold</span>
							<span class="font-mono tabular-nums">{$preferences.sweaterTemp}{unitSym}</span>
						</label>
						<input
							id="sweater"
							type="range"
							min={$preferences.unitSystem === 'metric' ? 10 : 50}
							max={$preferences.unitSystem === 'metric' ? 30 : 86}
							step="1"
							value={$preferences.sweaterTemp}
							oninput={(e) => updateThreshold('sweaterTemp', Number(e.currentTarget.value))}
							class="w-full cursor-pointer"
						/>
					</div>

					<div class="space-y-1.5">
						<label
							for="jacket"
							class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"
						>
							<span>Light Jacket Threshold</span>
							<span class="font-mono tabular-nums">{$preferences.jacketTemp}{unitSym}</span>
						</label>
						<input
							id="jacket"
							type="range"
							min={$preferences.unitSystem === 'metric' ? 0 : 32}
							max={$preferences.unitSystem === 'metric' ? 25 : 77}
							step="1"
							value={$preferences.jacketTemp}
							oninput={(e) => updateThreshold('jacketTemp', Number(e.currentTarget.value))}
							class="w-full cursor-pointer"
						/>
					</div>

					<div class="space-y-1.5">
						<label
							for="heavyJacket"
							class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"
						>
							<span>Heavy Coat Threshold</span>
							<span class="font-mono tabular-nums">{$preferences.heavyJacketTemp}{unitSym}</span>
						</label>
						<input
							id="heavyJacket"
							type="range"
							min={$preferences.unitSystem === 'metric' ? -10 : 14}
							max={$preferences.unitSystem === 'metric' ? 15 : 59}
							step="1"
							value={$preferences.heavyJacketTemp}
							oninput={(e) => updateThreshold('heavyJacketTemp', Number(e.currentTarget.value))}
							class="w-full cursor-pointer"
						/>
					</div>

					<div class="space-y-1.5">
						<label
							for="accessories"
							class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"
						>
							<span>Gloves & Beanie Threshold</span>
							<span class="font-mono tabular-nums">{$preferences.accessoriesTemp}{unitSym}</span>
						</label>
						<input
							id="accessories"
							type="range"
							min={$preferences.unitSystem === 'metric' ? -20 : -4}
							max={$preferences.unitSystem === 'metric' ? 10 : 50}
							step="1"
							bind:value={$preferences.accessoriesTemp}
							class="w-full cursor-pointer"
						/>
					</div>

					<div class="space-y-1.5">
						<label
							for="umbrella"
							class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"
						>
							<span>Rain / Umbrella Probability</span>
							<span class="font-mono tabular-nums">{$preferences.umbrellaProb}%</span>
						</label>
						<input
							id="umbrella"
							type="range"
							min="10"
							max="100"
							step="5"
							bind:value={$preferences.umbrellaProb}
							class="w-full cursor-pointer"
						/>
					</div>
				</div>

				<div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
					<p class="text-xs text-slate-500 dark:text-slate-400">
						Changes save locally on your device automatically.
					</p>
					{#if confirmReset}
						<div class="flex items-center gap-2">
							<button
								type="button"
								onclick={handleResetConfirm}
								class="min-h-[40px] rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
							>
								Confirm Reset
							</button>
							<button
								type="button"
								onclick={() => (confirmReset = false)}
								class="min-h-[40px] rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
							>
								Cancel
							</button>
						</div>
					{:else}
						<button
							type="button"
							onclick={() => (confirmReset = true)}
							class="min-h-[40px] rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-red-800 dark:hover:text-red-400"
						>
							Reset Defaults
						</button>
					{/if}
				</div>
			</section>
		</div>
	</div>
</div>