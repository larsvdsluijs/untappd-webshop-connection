import { Status } from '../core/compare';

export const STATUS_LABELS: Record<Status, string> = {
  new: '✓ Nog niet gedronken',
  drunk: '✕ Al gedronken',
  check: '? Controleren',
  unknown: '– Onbekend',
};

export const STATUS_STYLES: Record<Status, string> = {
  new: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200',
  drunk: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
  check: 'bg-line text-foreground',
  unknown: 'bg-line text-muted',
};
