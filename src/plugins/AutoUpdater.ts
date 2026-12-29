import { app } from 'electron';
import electronLog from 'electron-log';
import electronUpdater from 'electron-updater';
import { InitPlugin } from '../InitPlugin.ts';
import { NonBrowserWindowInitContext } from '../InitContext.ts';

/**
 * Options for configuring the AutoUpdater plugin.
 */
export interface AutoUpdaterOptions {
  /**
   * The update channel to use (e.g., 'stable', 'beta', 'alpha').
   * This determines which release channel the app will receive updates from.
   */
  channel?: string;
}

/**
 * Starts the auto update process, checking for updates every 3 minutes
 * and automatically installing the update once one is found.
 *
 * For more info, see https://www.electron.build/auto-update
 */
export class AutoUpdater<T extends { autoUpdateChannel?: string, autoUpdaterChannel?: string }> implements InitPlugin<T> {
  /**
   * @constructor
   * 
   * @param enabled - Indicates if the plugin is enabled. Used to disable the plugin in development. Defaults to `app.isPackaged`.
   */
   constructor(
     private readonly options: AutoUpdaterOptions = {},
     private readonly enabled: boolean = app.isPackaged,
   ) { }

  public async afterReady({ config, log }: NonBrowserWindowInitContext<T>): Promise<void> {
    const channel = this.options.channel || config.autoUpdaterChannel || config.autoUpdateChannel;
    if (this.enabled && channel) {
      this.startAutoUpdater(channel);
    } else if (this.enabled) {
      log.warn('channel was not set in the passed in options. AutoUpdater was not started.');
    }
  }

  private startAutoUpdater(autoUpdaterChannel: string): void {
    // electron-updater is CommonJS, so autoUpdater is only reachable through the default export.
    // It is read here because the first access creates the updater instance.
    const { autoUpdater } = electronUpdater;
    const threeMinutes = 180000;

    autoUpdater.channel = autoUpdaterChannel;
    autoUpdater.autoDownload = true;
    autoUpdater.logger = electronLog;

    autoUpdater.on('update-downloaded', () => {
      electronLog.info('Updated app downloaded... restarting');
      // https://www.electron.build/auto-update#module_electron-updater.AppUpdater+quitAndInstall
      autoUpdater.quitAndInstall(true, true);
    });

    autoUpdater.on('update-not-available', () => {
      electronLog.info('No update available. Will try again soon.');
    });

    // check for updates now and then every 3 minutes
    autoUpdater.checkForUpdates();
    setInterval(() => {
      autoUpdater.checkForUpdates();
    }, threeMinutes);
  }
}


