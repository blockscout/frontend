// SPDX-License-Identifier: LicenseRef-Blockscout

export type MonitoringLevel = 'warn' | 'error' | 'critical';

export type MonitoringData = Readonly<Record<string, unknown>>;

export interface LabeledError {
  readonly message: string;
  readonly error: Error;
}

export type ReportSubject = string | Error | LabeledError;

interface ReportBase {
  readonly level: MonitoringLevel;
  readonly data: MonitoringData | undefined;
  // epoch milliseconds of the original call
  readonly timestamp: number;
  // the report waited for its provider's SDK to load, so it reaches the provider later than `timestamp`
  readonly isReplayed: boolean;
  // caught by the window error listener, not reported by app code
  readonly isUncaught: boolean;
}

interface MessageReport extends ReportBase {
  readonly message: string;
  readonly error: undefined;
}

interface ErrorReport extends ReportBase {
  // the call site's own title for the error, when it gave one
  readonly message: string | undefined;
  readonly error: Error;
}

export type MonitoringReport = MessageReport | ErrorReport;
