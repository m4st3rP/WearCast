<script lang="ts">
	import {
		preferences,
		calibrationLog,
		clearCalibrationLog,
		setUnitSystem,
		setActivityProfile,
		setSchedulePreset,
		setCustomScheduleWindow,
		setNotificationsEnabled,
		setNotificationTime,
		setSensitivity,
		setUmbrellaProb,
		resetPreferences,
		updateThreshold,
		THRESHOLD_BOUNDS_C,
		type Preferences,
		type SchedulePreset,
		type ThresholdKey
	} from '$lib/stores/preferences';
	import {
		deriveCalibrationInsight,
		formatConditionBucket
	} from '$lib/utils/calibration';
	import { theme, type Theme } from '$lib/stores/theme';
	import {
		notificationStatus,
		openAndroidBatterySettings,
		openAndroidExactAlarmSettings,
		requestNotificationPermission,
		scheduleDailyNotification,
		sendTestNotification
	} from '$lib/utils/notifications';
	import {
		celsiusFromDisplayTemp,
		displayTempFromCelsius,
		formatTempDeltaFromCelsius
	} from '$lib/utils/utci';
	import type { ActivityProfile } from '$lib/utils/recommendation';
	import Icons from '$lib/components/Icons.svelte';
	import PWAInstallButton from '$lib/components/PWAInstallButton.svelte';

	let testFeedback = $state<string | null>(null);
	let confirmReset = $state(false);

	const themeOptions: Theme[] = ['light', 'dark', 'system'];
	const activityOptions: Array<{ id: ActivityProfile; label: string }> = [
		{ id: 'casual', label: 'Casual' },
		{ id: 'commute', label: 'Commute' },
		{ id: 'active', label: 'Active' }
	];
	const scheduleOptions: Array<{ id: SchedulePreset; label: string }> = [
		{ id: 'now', label: 'Now' },
		{ id: 'commute', label: 'Commute' },
		{ id: 'workday', label: 'Workday' },
		{ id: 'evening', label: 'Evening' },
		{ id: 'custom', label: 'Custom' }
	];
	const hourChoices = Array.from({ length: 24 }, (_, i) => i);

	let unitSym = $derived($preferences.unitSystem === 'metric' ? '°C' : '°F');

	let sensitivityLabel = $derived.by(() => {
		const s = $preferences.sensitivity;
		if (s <= -2) return 'Runs very warm';
		if (s < 0) return 'Runs slightly warm';
		if (s === 0) return 'Neutral baseline';
		if (s < 2) return 'Feels slightly colder';
		return 'Feels cold easily';
	});

	let formattedSensitivity = $derived(
		formatTempDeltaFromCelsius($preferences.sensitivity, $preferences.unitSystem, {
			signed: true,
			allowHalf: $preferences.unitSystem === 'metric'
		})
	);

	let sensitivitySliderValue = $derived(
		$preferences.unitSystem === 'imperial'
			? Math.round($preferences.sensitivity * 1.8)
			: $preferences.sensitivity
	);

	let minSensitivityLabel = $derived(
		formatTempDeltaFromCelsius(-5, $preferences.unitSystem, { signed: true })
	);

	let maxSensitivityLabel = $derived(
		formatTempDeltaFromCelsius(5, $preferences.unitSystem, { signed: true })
	);

	let calibrationInsight = $derived(deriveCalibrationInsight($calibrationLog));
	let previewQueue = $derived($notificationStatus.upcoming.slice(0, 5));

	let permissionLabel = $derived.by(() => {
		switch ($notificationStatus.permissionState) {
			case 'granted':
				return 'Granted';
			case 'denied':
				return 'Blocked in Settings';
			case 'unsupported':
				return 'Not Supported';
			default:
				return 'Not Yet Requested';
		}
	});

	let exactAlarmLabel = $derived.by(() => {
		if ($notificationStatus.platform !== 'android') return 'Android APK Only';
		if ($notificationStatus.exactAlarmState === 'granted') return 'Granted';
		if ($notificationStatus.exactAlarmState === 'denied') return 'Needs Permission';
		return 'Checking...';
	});

	let batteryOptLabel = $derived.by(() => {
		if ($notificationStatus.platform !== 'android') return 'Android APK Only';
		if ($notificationStatus.ignoringBatteryOptimizations === true) return 'Unrestricted';
		if ($notificationStatus.ignoringBatteryOptimizations === false) return 'Optimized (May Delay)';
		return 'Unknown';
	});

	let needsAndroidAttention = $derived(
		$notificationStatus.platform === 'android' &&
			($notificationStatus.exactAlarmState === 'denied' ||
				$notificationStatus.ignoringBatteryOptimizations === false)
	);

	function updateUnit(target: Preferences['unitSystem']) {
		setUnitSystem(target);
	}

	function displayBound(key: ThresholdKey, bound: 'min' | 'max'): number {
		return displayTempFromCelsius(THRESHOLD_BOUNDS_C[key][bound], $preferences.unitSystem);
	}

	function displayThreshold(key: ThresholdKey): number {
		return displayTempFromCelsius($preferences[key], $preferences.unitSystem);
	}

	function handleThresholdInput(key: ThresholdKey, rawDisplayValue: number) {
		const celsius = celsiusFromDisplayTemp(rawDisplayValue, $preferences.unitSystem);
		updateThreshold(key, celsius);
	}

	function handleSensitivityInput(rawDisplayValue: number) {
		const celsius =
			$preferences.unitSystem === 'imperial' ? rawDisplayValue / 1.8 : rawDisplayValue;
		setSensitivity(celsius);
	}

	async function handleToggleNotifications() {
		const nextEnabled = !$preferences.notificationsEnabled;
		setNotificationsEnabled(nextEnabled);
		if (nextEnabled) {
			const perm = await requestNotificationPermission();
			if (perm === 'denied') {
				testFeedback =
					'Notifications are blocked by your browser or OS settings. Queue preview remains available below.';
			}
		}
	}

	async function handleGrantPermission() {
		const perm = await requestNotificationPermission();
		if (perm === 'granted') {
			await scheduleDailyNotification({ force: true });
			testFeedback = 'Notification permission granted and schedule synced.';
		} else {
			testFeedback = 'Notification permission was not granted.';
		}
	}

	async function handleTestNotification() {
		testFeedback = 'Sending test alert...';
		const res = await sendTestNotification();
		testFeedback = res.message;
	}

	async function handleReschedule() {
		testFeedback = 'Refreshing daily schedule...';
		await scheduleDailyNotification({ force: true });
		testFeedback = `Schedule synced (${$notificationStatus.scheduledCount} offline backup alerts queued).`;
	}

	function handleResetConfirm() {
		resetPreferences();
		confirmReset = false;
		testFeedback =
			'All clothing thresholds and sensitivity restored to defaults (units and notifications kept).';
	}

	function formatQueueDate(date: Date): string {
		return date.toLocaleDateString(undefined, {
			weekday: 'short',
			month: 'short',
			day: 'numeric'
		});
	}

	function padHour(h: number): string {
		return `${String(h).padStart(2, '0')}:00`;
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
		<!-- LEFT COLUMN: General & Notifications -->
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
									onclick={() => setActivityProfile(act.id)}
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

					<!-- Default Out-of-House Window -->
					<div class="space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
						<div>
							<span class="block text-sm font-medium text-slate-800 dark:text-slate-200">
								Out-of-House Window
							</span>
							<span class="text-xs text-slate-500 dark:text-slate-400">
								Choose which hours WearCast dresses you for across Today, Outlook, and morning alerts.
							</span>
						</div>
						<div class="flex flex-wrap gap-1.5">
							{#each scheduleOptions as opt (opt.id)}
								<button
									type="button"
									aria-pressed={$preferences.schedulePreset === opt.id}
									onclick={() => setSchedulePreset(opt.id)}
									class="min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors {$preferences.schedulePreset ===
									opt.id
										? 'border-[#0F62FE] bg-[#0F62FE]/8 text-[#0F62FE] dark:border-[#60A5FA] dark:bg-[#60A5FA]/12 dark:text-[#60A5FA]'
										: 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-300 dark:hover:bg-slate-800'}"
								>
									{opt.label}
								</button>
							{/each}
						</div>
						{#if $preferences.schedulePreset === 'custom'}
							<div class="flex items-center gap-2 pt-1 text-xs">
								<label for="settings-win-start" class="text-slate-500 dark:text-slate-400">From</label>
								<select
									id="settings-win-start"
									value={$preferences.customWindowStart}
									onchange={(e) => {
										const start = Number(e.currentTarget.value);
										setCustomScheduleWindow(start, Math.max(start + 1, $preferences.customWindowEnd));
									}}
									class="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100"
								>
									{#each hourChoices.slice(0, 23) as h (h)}
										<option value={h}>{padHour(h)}</option>
									{/each}
								</select>
								<label for="settings-win-end" class="text-slate-500 dark:text-slate-400">to</label>
								<select
									id="settings-win-end"
									value={$preferences.customWindowEnd}
									onchange={(e) => {
										const end = Number(e.currentTarget.value);
										setCustomScheduleWindow(Math.min($preferences.customWindowStart, end - 1), end);
									}}
									class="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100"
								>
									{#each hourChoices.slice(1) as h (h)}
										<option value={h} disabled={h <= $preferences.customWindowStart}>
											{padHour(h)}
										</option>
									{/each}
								</select>
							</div>
						{/if}
					</div>

					<!-- In-App PWA Install Prompt -->
					<PWAInstallButton />
				</div>
			</section>

			<!-- Daily Notifications (clean primary controls + collapsible diagnostics) -->
			<section class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]">
				<div class="flex items-start justify-between gap-4">
					<div>
						<h2 class="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
							Daily Notifications
						</h2>
						<p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
							Fresh morning outfit alerts with offline backup coverage.
						</p>
					</div>
					<button
						type="button"
						role="switch"
						aria-checked={$preferences.notificationsEnabled}
						aria-label="Enable daily outfit recommendation notifications"
						onclick={handleToggleNotifications}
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
								value={$preferences.notificationTime}
								oninput={(e) => setNotificationTime(e.currentTarget.value)}
								onchange={(e) => setNotificationTime(e.currentTarget.value)}
								class="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-[#0F62FE] focus:outline-none dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100 dark:focus:border-[#60A5FA]"
							/>
						</div>

						<!-- Primary Alert Actions -->
						<div class="flex flex-wrap gap-2">
							{#if $notificationStatus.permissionState === 'prompt'}
								<button
									type="button"
									onclick={handleGrantPermission}
									class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F62FE] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0043CE]"
								>
									<Icons name="bell" size={15} />
									<span>Enable Alerts</span>
								</button>
							{/if}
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
								<span>Sync Schedule</span>
							</button>
						</div>

						{#if testFeedback}
							<p class="text-xs font-medium text-[#0F62FE] dark:text-[#60A5FA]" role="status">
								{testFeedback}
							</p>
						{/if}

						<!-- Upcoming Queue Preview -->
						{#if previewQueue.length > 0}
							<div class="space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
								<div class="flex items-center justify-between text-xs">
									<span class="font-semibold text-slate-800 dark:text-slate-200">
										Upcoming Alerts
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

						<!-- Collapsible Delivery Diagnostics (keeps everyday Settings clean) -->
						<details
							open={needsAndroidAttention}
							class="group border-t border-slate-100 pt-4 dark:border-slate-800"
						>
							<summary class="flex min-h-[40px] cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-slate-700 transition-colors hover:text-slate-950 dark:text-slate-300 dark:hover:text-white">
								<span>Delivery Diagnostics & Permissions</span>
								<span class="text-slate-400 transition-transform duration-200 group-open:rotate-180">
									<Icons name="chevron-down" size={16} />
								</span>
							</summary>

							<div class="mt-3 space-y-3 text-xs">
								<ul class="space-y-1.5 text-slate-600 dark:text-slate-400">
									<li class="flex justify-between gap-2">
										<span>Notification Permission</span>
										<span class="font-medium text-slate-900 dark:text-slate-200">
											{permissionLabel}
										</span>
									</li>
									<li class="flex justify-between gap-2">
										<span>Offline Backup Queue</span>
										<span class="font-mono font-medium text-slate-900 tabular-nums dark:text-slate-200">
											{$notificationStatus.scheduledCount} alerts queued
										</span>
									</li>
									<li class="flex justify-between gap-2">
										<span>Daily Fresh Refresh Worker</span>
										<span class="font-medium text-slate-900 dark:text-slate-200">
											{$notificationStatus.platform === 'android'
												? $notificationStatus.backgroundWorkerActive
													? 'WorkManager Active (Daily)'
													: 'Not Scheduled'
												: 'Android APK Only'}
										</span>
									</li>
									<li class="flex justify-between gap-2">
										<span>Exact Alarm Access</span>
										<span class="font-medium text-slate-900 dark:text-slate-200">
											{exactAlarmLabel}
										</span>
									</li>
									<li class="flex justify-between gap-2">
										<span>Battery Optimization</span>
										<span class="font-medium text-slate-900 dark:text-slate-200">
											{batteryOptLabel}
										</span>
									</li>
								</ul>

								{#if $notificationStatus.platform === 'android'}
									<div class="flex flex-wrap gap-2 pt-1">
										{#if $notificationStatus.exactAlarmState !== 'granted'}
											<button
												type="button"
												onclick={openAndroidExactAlarmSettings}
												class="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-amber-950 transition-colors hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200"
											>
												<span>Allow Exact Alarms</span>
											</button>
										{/if}
										<button
											type="button"
											onclick={openAndroidBatterySettings}
											class="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"
										>
											<span>Battery Settings</span>
										</button>
									</div>
								{/if}
							</div>
						</details>
					</div>
				{/if}
			</section>
		</div>

		<!-- RIGHT COLUMN: Thermal Sensitivity, Calibration History & UTCI Clothing Thresholds -->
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
						{formattedSensitivity}
					</span>
				</div>

				<div class="mt-4 space-y-2">
					<label for="sensitivity" class="flex justify-between text-xs text-slate-500 dark:text-slate-400">
						<span>Runs Warm ({minSensitivityLabel})</span>
						<span class="font-medium text-slate-700 dark:text-slate-200">{sensitivityLabel}</span>
						<span>Feels Cold ({maxSensitivityLabel})</span>
					</label>
					<input
						id="sensitivity"
						type="range"
						min={$preferences.unitSystem === 'imperial' ? -9 : -5}
						max={$preferences.unitSystem === 'imperial' ? 9 : 5}
						step={$preferences.unitSystem === 'imperial' ? 1 : 0.5}
						value={sensitivitySliderValue}
						oninput={(e) => handleSensitivityInput(Number(e.currentTarget.value))}
						class="w-full cursor-pointer"
					/>
				</div>

				{#if $calibrationLog.length > 0}
					<div class="mt-4 rounded-xl bg-slate-50 px-3.5 py-3 text-xs dark:bg-[#0D1117]">
						<div class="flex items-center justify-between gap-2">
							<span class="font-semibold text-slate-700 dark:text-slate-200">
								Comfort Log ({$calibrationLog.length})
							</span>
							<button
								type="button"
								onclick={clearCalibrationLog}
								class="text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
							>
								Clear Log
							</button>
						</div>
						{#if calibrationInsight}
							<p class="mt-1 text-[#0F62FE] dark:text-[#60A5FA]">{calibrationInsight}</p>
						{/if}
						<ul class="mt-2 space-y-1 text-slate-500 dark:text-slate-400">
							{#each $calibrationLog.slice(0, 3) as entry (entry.id)}
								<li class="flex items-center justify-between gap-2">
									<span>
										{entry.verdict === 'cold'
											? 'Too Cold'
											: entry.verdict === 'warm'
												? 'Too Warm'
												: 'Just Right'}
										· {formatConditionBucket(entry.conditionBucket)}
									</span>
									<span class="font-mono tabular-nums">
										{formatTempDeltaFromCelsius(entry.newSensitivity, $preferences.unitSystem, {
											signed: true,
											allowHalf: true
										})}
									</span>
								</li>
							{/each}
						</ul>
					</div>
				{/if}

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
							<span class="font-mono tabular-nums">{displayThreshold('shortsTemp')}{unitSym}</span>
						</label>
						<input
							id="shorts"
							type="range"
							min={displayBound('shortsTemp', 'min')}
							max={displayBound('shortsTemp', 'max')}
							step="1"
							value={displayThreshold('shortsTemp')}
							oninput={(e) => handleThresholdInput('shortsTemp', Number(e.currentTarget.value))}
							class="w-full cursor-pointer"
						/>
					</div>

					<div class="space-y-1.5">
						<label
							for="sweater"
							class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"
						>
							<span>Sweater / Hoodie Threshold</span>
							<span class="font-mono tabular-nums">{displayThreshold('sweaterTemp')}{unitSym}</span>
						</label>
						<input
							id="sweater"
							type="range"
							min={displayBound('sweaterTemp', 'min')}
							max={displayBound('sweaterTemp', 'max')}
							step="1"
							value={displayThreshold('sweaterTemp')}
							oninput={(e) => handleThresholdInput('sweaterTemp', Number(e.currentTarget.value))}
							class="w-full cursor-pointer"
						/>
					</div>

					<div class="space-y-1.5">
						<label
							for="jacket"
							class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"
						>
							<span>Light Jacket Threshold</span>
							<span class="font-mono tabular-nums">{displayThreshold('jacketTemp')}{unitSym}</span>
						</label>
						<input
							id="jacket"
							type="range"
							min={displayBound('jacketTemp', 'min')}
							max={displayBound('jacketTemp', 'max')}
							step="1"
							value={displayThreshold('jacketTemp')}
							oninput={(e) => handleThresholdInput('jacketTemp', Number(e.currentTarget.value))}
							class="w-full cursor-pointer"
						/>
					</div>

					<div class="space-y-1.5">
						<label
							for="heavyJacket"
							class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"
						>
							<span>Heavy Coat Threshold</span>
							<span class="font-mono tabular-nums">{displayThreshold('heavyJacketTemp')}{unitSym}</span>
						</label>
						<input
							id="heavyJacket"
							type="range"
							min={displayBound('heavyJacketTemp', 'min')}
							max={displayBound('heavyJacketTemp', 'max')}
							step="1"
							value={displayThreshold('heavyJacketTemp')}
							oninput={(e) => handleThresholdInput('heavyJacketTemp', Number(e.currentTarget.value))}
							class="w-full cursor-pointer"
						/>
					</div>

					<div class="space-y-1.5">
						<label
							for="accessories"
							class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"
						>
							<span>Gloves & Beanie Threshold</span>
							<span class="font-mono tabular-nums">{displayThreshold('accessoriesTemp')}{unitSym}</span>
						</label>
						<input
							id="accessories"
							type="range"
							min={displayBound('accessoriesTemp', 'min')}
							max={displayBound('accessoriesTemp', 'max')}
							step="1"
							value={displayThreshold('accessoriesTemp')}
							oninput={(e) => handleThresholdInput('accessoriesTemp', Number(e.currentTarget.value))}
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
							value={$preferences.umbrellaProb}
							oninput={(e) => setUmbrellaProb(Number(e.currentTarget.value))}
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
								class="min-h-[40px] rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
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