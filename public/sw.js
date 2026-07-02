// DoseGuard Background Notification Service Worker
// Keeps running in the browser background even if the main tab is closed or inactive.

let medications = [];
let takenLogs = [];
let notifiedMedsToday = {}; // Keep track of notified meds on specific days to prevent duplicate rings

// Helper to convert time strings (e.g. "08:30 AM", "8:30am", "14:30") to minutes since midnight for robust comparison
function timeStringToMinutes(timeStr) {
  if (!timeStr) return null;
  const ampmMatch = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const minutes = parseInt(ampmMatch[2], 10);
    const ampm = ampmMatch[3].toUpperCase();
    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }
  const militaryMatch = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (militaryMatch) {
    const hours = parseInt(militaryMatch[1], 10);
    const minutes = parseInt(militaryMatch[2], 10);
    return hours * 60 + minutes;
  }
  return null;
}

// Helper to get today's date string in YYYY-MM-DD local format
function getTodayDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  console.log('[DoseGuard SW] Installed');
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
  console.log('[DoseGuard SW] Activated and Claimed clients');
});

// Listen to message channel to synchronize schedule state from React app
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SYNC_DATA') {
    medications = event.data.medications || [];
    takenLogs = event.data.takenLogs || [];
    console.log('[DoseGuard SW] Synced state. Meds count:', medications.length, 'Logs count:', takenLogs.length);
  }
});

// Periodic alarm verification running directly inside background service worker
function checkBackgroundAlarms() {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const formattedHours = String(hours % 12 || 12).padStart(2, '0');
  const formattedMinutes = String(minutes).padStart(2, '0');
  const currentLocalTime = `${formattedHours}:${formattedMinutes} ${ampm}`;
  const todayStr = getTodayDateString();

  if (!medications || medications.length === 0) return;

  medications.forEach(med => {
    const medTimeMins = timeStringToMinutes(med.scheduledTime);
    const sysTimeMins = timeStringToMinutes(currentLocalTime);

    // Check if scheduled time matches exact local system time
    if (medTimeMins !== null && sysTimeMins !== null && medTimeMins === sysTimeMins) {
      // 1. Verify it was not already marked as taken today in synced logs
      const isTaken = takenLogs.some(
        log => log.medicationId === med.id && log.date === todayStr
      );
      if (isTaken) return;

      // 2. Prevent spamming multiple notifications within the same minute
      const trackingKey = `${med.id}-${todayStr}-${formattedMinutes}`;
      if (notifiedMedsToday[trackingKey]) return;

      notifiedMedsToday[trackingKey] = true;

      // Trigger standard OS/Browser system-level notification
      try {
        const hasPermission = typeof Notification !== 'undefined' && Notification.permission === 'granted';
        if (self.registration && hasPermission) {
          self.registration.showNotification(`DoseGuard: Medication Reminder ⏰`, {
            body: `It's ${med.scheduledTime}! Please take ${med.dosage} of ${med.name} (${med.dosageType || 'medication'}).`,
            vibrate: [200, 100, 200, 100, 200, 100, 300],
            requireInteraction: true,
            tag: `med-alarm-${med.id}-${todayStr}`,
            actions: [
              { action: 'open', title: 'Open DoseGuard 📂' }
            ]
          });
          console.log('[DoseGuard SW] Triggered background notification for:', med.name);
        }
      } catch (notiError) {
        console.warn('[DoseGuard SW] Error triggering background showNotification:', notiError);
      }
    }
  });
}

// Run background alarm evaluator every 10 seconds to catch exact matches accurately
setInterval(checkBackgroundAlarms, 10000);

// Notification interactive click events
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // If a DoseGuard tab is already open, focus it
      for (const client of clientList) {
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      // If no tab is open, launch a new instance of the application
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
    })
  );
});
