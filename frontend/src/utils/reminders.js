import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const REMINDER_KEY = 'mydiary_daily_reminder';
const DAILY_NOTIFICATION_ID = 1001;

export const DEFAULT_REMINDER = {
  enabled: false,
  time: '21:00',
  lastFiredDate: ''
};

function isNative() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function loadReminderSettings() {
  try {
    const raw = localStorage.getItem(REMINDER_KEY);
    if (!raw) return { ...DEFAULT_REMINDER };
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed.enabled),
      time: typeof parsed.time === 'string' && /^\d{2}:\d{2}$/.test(parsed.time) ? parsed.time : '21:00',
      lastFiredDate: typeof parsed.lastFiredDate === 'string' ? parsed.lastFiredDate : ''
    };
  } catch {
    return { ...DEFAULT_REMINDER };
  }
}

export function saveReminderSettings(settings) {
  const next = {
    enabled: Boolean(settings.enabled),
    time: typeof settings.time === 'string' && /^\d{2}:\d{2}$/.test(settings.time) ? settings.time : '21:00',
    lastFiredDate: typeof settings.lastFiredDate === 'string' ? settings.lastFiredDate : ''
  };
  try {
    localStorage.setItem(REMINDER_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }

  // Sync native Android local notification schedule asynchronously
  syncNativeReminderSchedule(next).catch(() => {});
  return next;
}

export async function syncNativeReminderSchedule(settings) {
  if (!isNative()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: DAILY_NOTIFICATION_ID }] });
    if (!settings?.enabled) return;

    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;

    const [hhStr, mmStr] = String(settings.time || '21:00').split(':');
    const hour = Number(hhStr) || 21;
    const minute = Number(mmStr) || 0;

    await LocalNotifications.schedule({
      notifications: [
        {
          id: DAILY_NOTIFICATION_ID,
          title: 'MyDiary Evening Reflection',
          body: 'Take a quiet moment to capture today’s thoughts and mood.',
          schedule: {
            on: { hour, minute },
            repeats: true,
            allowWhileIdle: true
          },
          smallIcon: 'ic_stat_mydiary',
          autoCancel: true
        }
      ]
    });
  } catch (err) {
    console.warn('Could not schedule native reminder:', err?.message);
  }
}

export async function requestNotificationPermission() {
  if (isNative()) {
    try {
      const res = await LocalNotifications.requestPermissions();
      return res.display === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  if (typeof Notification === 'undefined') {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function showDiaryNotification(title, body) {
  if (isNative()) {
    LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Date.now() % 100000) + 2000,
          title,
          body,
          schedule: { at: new Date(Date.now() + 500) },
          autoCancel: true
        }
      ]
    }).catch(() => {});
    return true;
  }
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return false;
  }
  try {
    new Notification(title, {
      body,
      icon: '/favicon.svg'
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Generates an RFC 5545 .ics recurring daily ritual calendar reminder file.
 */
export function generateRitualIcs({ time = '21:00', title = 'MyDiary Quiet Reflection' } = {}) {
  const [hh, mm] = String(time || '21:00').split(':').map(v => v.padStart(2, '0'));
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const stamp = `${y}${m}${d}T${hh}${mm}00`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MyDiary//Daily Ritual Reminder//EN',
    'BEGIN:VEVENT',
    `UID:mydiary-ritual-${Date.now()}@mydiary.local`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${stamp}`,
    'DURATION:PT15M',
    'RRULE:FREQ=DAILY',
    `SUMMARY:${title}`,
    'DESCRIPTION:Take a quiet moment to write today\'s thoughts in MyDiary.',
    'BEGIN:VALARM',
    'TRIGGER:-PT0M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Time for your daily reflection in MyDiary',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
}
