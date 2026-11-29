/** @format */

import { ExtensionBuilder } from '@xernerx/extension-builder';
import { XernerxClient, XernerxShardClient } from '@xernerx/framework';

import { BaseClient, BaseClientOptions } from './BaseClient.js';
import { post } from '../functions/post.js';
import { terminal } from '@xernerx/terminal';

const t = terminal.child({ scope: 'XS' });

/**
 * Configuration settings for the {@link XernerxStats} auto-sync client.
 */
export interface XernerxStatsSettings extends BaseClientOptions {
	/** Interval in milliseconds between automatic telemetry posts (defaults to `1800000` / 30 minutes). */
	interval?: number;
	/** Xernerx Suite API bearer token. */
	token: string;
}

/**
 * Automatic telemetry reporter extension for `@xernerx/framework` (`XernerxClient` or `XernerxShardClient`).
 *
 * Waits for all shards/clusters to report ready statistics, posts an initial snapshot to the Xernerx Suite API,
 * and schedules periodic updates at `settings.interval`.
 */
export class XernerxStats extends ExtensionBuilder<XernerxShardClient | XernerxClient, XernerxStatsSettings> {
	/** Xernerx API bearer token used for `Authorization` headers. */
	public readonly token: string;
	/** Resolved Xernerx API base URL without a trailing slash. */
	public readonly url: string;
	/** Resolved settings for telemetry posting and interval scheduling. */
	public readonly settings: XernerxStatsSettings;

	private started = false;
	private posting = false;
	private collectorTimer: ReturnType<typeof setInterval> | null = null;
	private intervalTimer: ReturnType<typeof setInterval> | null = null;

	/**
	 * Attaches automatic telemetry reporting to a `XernerxClient` or `XernerxShardClient`.
	 * @param client - Standalone `XernerxClient` or primary `XernerxShardClient` manager.
	 * @param settings - API token, posting interval, and optional API base URL settings.
	 */
	constructor(client: XernerxShardClient | XernerxClient, settings: XernerxStatsSettings = { interval: 30 * 60000, token: '' }) {
		super('XernerxStats', settings);

		const base = new BaseClient(settings.token, { url: settings.url, dev: settings.dev });
		this.token = base.token;
		this.url = base.url;
		this.settings = settings;

		if (client) {
			if ((client as XernerxClient).sharded) throw new Error(`Cannot post stats from a sharded client, move this to the main client.`);
			this.client = client;
		}
	}

	/**
	 * Initializes automatic telemetry collection and periodic API reporting for the attached client.
	 * @param client - Standalone `XernerxClient` or primary `XernerxShardClient` manager.
	 */
	public override async main(client: XernerxShardClient | XernerxClient = this._client) {
		if (!client) return;
		if ((client as XernerxClient).sharded) throw new Error(`Cannot post stats from a sharded client, move this to the main client.`);
		this._client = client;
		if (this.started) return;
		this.started = true;
		void this.update(client);
	}

	private async postSnapshot(id: string, client: XernerxShardClient | XernerxClient | any) {
		if (this.posting) return;
		this.posting = true;
		try {
			await post({ id, ...client.stats }, this.token, this.url);
			t.log(`Successfully posted stats.`);
		} catch (err: any) {
			t.error(err?.message || String(err));
		} finally {
			this.posting = false;
		}
	}

	private async update(client: XernerxShardClient | XernerxClient | any) {
		if (this.collectorTimer) {
			clearInterval(this.collectorTimer);
			this.collectorTimer = null;
		}

		let checking = false;
		let completed = false;

		const collector = setInterval(async () => {
			if (checking || completed) return;
			checking = true;

			try {
				if (!client.stats) return;
				if (!client.stats.shards) client.stats.shards = [];

				if (client.stats.shards.length == (client as XernerxShardClient).totalClusters || (client as XernerxShardClient).totalClusters == undefined) {
					if (client.stats.guildCount === null) return;

					const id = (client as XernerxClient)?.user?.id || (await client.fetchClientValues?.('user.id')?.catch(() => []))?.[0];
					if (!id || completed) return;

					completed = true;
					clearInterval(collector);
					this.collectorTimer = null;

					await this.postSnapshot(id, client);

					if (this.intervalTimer) {
						clearInterval(this.intervalTimer);
					}

					this.intervalTimer = setInterval(
						() => {
							void this.postSnapshot(id, client);
						},
						this.settings.interval || 30 * 60000
					);
				}
			} finally {
				checking = false;
			}
		}, 5000);

		this.collectorTimer = collector;
	}
}
