import { useState, useEffect, ReactNode, useRef } from 'react';
import { 
  Sun, 
  SunMedium, 
  Sunset, 
  Moon, 
  Plus, 
  Search, 
  RotateCcw, 
  Check, 
  Trash2, 
  Bell, 
  BellOff,
  Sparkles,
  Info,
  CheckCircle,
  HelpCircle,
  Calendar,
  Share2
} from 'lucide-react';
import { Medication, TakenLog, TimeBlock, DosageType } from './types';
import { DEFAULT_MEDICATIONS } from './data/defaultMedications';
import { DatePicker } from './components/DatePicker';
import { ProgressRing } from './components/ProgressRing';
import { AddMedicationModal } from './components/AddMedicationModal';
import { MedicationIcon } from './components/MedicationIcon';

interface MedicineInsight {
  generalTip: string;
  clinicalPharmacology: string;
}

const MEDICINE_TYPE_INSIGHTS: Record<DosageType, MedicineInsight> = {
  pill: {
    generalTip: "Take with a full glass of water (approx. 240ml) while sitting or standing to prevent the pill from getting lodged in your esophagus.",
    clinicalPharmacology: "Assess patient's renal function (GFR) periodically. Oral solid formulations depend on adequate gastrointestinal transit time and pH-dependent disintegration for optimal dissolution."
  },
  capsule: {
    generalTip: "Do not open, crush, or chew capsules unless directed. The capsule shell is designed to protect your stomach or control release rate.",
    clinicalPharmacology: "Controlled-release or enteric-coated gelatin capsule shells protect active substances from gastric acidity. Crushing is contraindicated due to risk of dose-dumping."
  },
  tablet: {
    generalTip: "Store in a cool, dry place away from moisture. If scored and split, use a clean tablet splitter and consume the other half within 24 hours.",
    clinicalPharmacology: "Observe for hepatic first-pass metabolism. Advise patient to maintain consistent fluid intake to minimize crystalluria for specific sulfonamides/compounds."
  },
  liquid: {
    generalTip: "Always use the graduated dosing syringe or cup provided with the bottle. Shake well before each use to ensure even drug distribution.",
    clinicalPharmacology: "Liquid suspensions are susceptible to sedimentation. Ensure vigorous agitation to prevent sub-therapeutic or toxic dose variance. Monitor sorbitol excipient sensitivities."
  },
  syringe: {
    generalTip: "Rotate injection sites (e.g., abdomen, thighs) with each dose to prevent tissue scarring and lipodystrophy. Dispose of used needles in a sharps container.",
    clinicalPharmacology: "Subcutaneous or intramuscular administration bypasses first-pass hepatic extraction. Monitor site for localized reactions, and track serum therapeutic levels."
  },
  inhaler: {
    generalTip: "Rinse your mouth with warm water and spit it out after each use to prevent dry mouth, throat irritation, or oral yeast infections.",
    clinicalPharmacology: "Local deposition in the oropharynx can lead to topical candidiasis or dysphonia. Encourage spacer device usage to optimize bronchio-alveolar distribution."
  },
  drops: {
    generalTip: "Avoid touching the dropper tip to your eye, ear, or fingers to keep it sterile. Press gently on the inner corner of your eye for 1 minute after drops.",
    clinicalPharmacology: "Aseptic administration is paramount. Nasolacrimal occlusion (inner eye pressure) reduces systemic absorption via mucous membranes, decreasing cardiovascular/pulmonary side-effects."
  },
  powder: {
    generalTip: "Dissolve completely in the recommended amount of liquid (water or juice) and drink the entire mixture immediately.",
    clinicalPharmacology: "Dry powders require precise dilution to maintain appropriate tonicity and osmolarity. Check for potential drug-excipient interactions in solution."
  }
};

const CONTEXT_INSIGHTS: Record<string, MedicineInsight> = {
  'Before Food': {
    generalTip: "Take on an empty stomach, either 1 hour before or 2 hours after meals, to ensure the medicine is fully absorbed without food interference.",
    clinicalPharmacology: "Administer on an empty stomach (1h ante cibum or 2h post cibum). Food intake alters gastric pH and physical barrier properties, significantly reducing the Cmax and AUC of this agent."
  },
  'Empty Stomach': {
    generalTip: "Take with water immediately upon waking or as scheduled, and wait at least 30-60 minutes before eating or drinking other beverages.",
    clinicalPharmacology: "Optimal absorption is highly dependent on minimal gastric content. Avoid calcium or iron-fortified juices which chelate with the active pharmaceutical ingredient."
  },
  'After Food': {
    generalTip: "Take immediately after eating a meal or a substantial snack to protect your stomach lining from irritation and reduce nausea.",
    clinicalPharmacology: "Administer postprandially (post cibum). Concomitant food presence increases gastric transit time, stimulates bile flow, and enhances bioavailability of lipophilic compounds while protecting mucosal integrity."
  },
  'With Food': {
    generalTip: "Take during your meal. Eating food along with this medicine helps your body absorb the active ingredients much better.",
    clinicalPharmacology: "Administer concomitantly with meals. High-fat/high-calorie food co-administration significantly increases micellar solubilization and lymphatic absorption of this therapeutic agent."
  },
  'Anytime': {
    generalTip: "This medicine can be taken with or without food. Keep your timing consistent every day to maintain steady levels in your body.",
    clinicalPharmacology: "Pharmacokinetics are independent of food co-administration. Emphasize consistent dosing intervals to maintain steady-state plasma concentrations."
  }
};

// Helper to convert time strings (e.g. "08:30 AM", "8:30am", "14:30") to minutes since midnight for robust comparison
const timeStringToMinutes = (timeStr: string): number | null => {
  if (!timeStr) return null;
  // Try matching HH:MM AM/PM or H:MM AM/PM
  const ampmMatch = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const minutes = parseInt(ampmMatch[2], 10);
    const ampm = ampmMatch[3].toUpperCase();
    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }
  // Try matching 24-hour format HH:MM
  const militaryMatch = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (militaryMatch) {
    const hours = parseInt(militaryMatch[1], 10);
    const minutes = parseInt(militaryMatch[2], 10);
    return hours * 60 + minutes;
  }
  return null;
};

// Helper to get formatted today string: YYYY-MM-DD
const getTodayDateString = () => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export default function App() {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());
  const [medications, setMedications] = useState<Medication[]>([]);
  const [takenLogs, setTakenLogs] = useState<TakenLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'taken' | 'pending'>('all');
  
  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalTimeBlock, setModalTimeBlock] = useState<TimeBlock | undefined>(undefined);
  
  // Streak state
  const [streak, setStreak] = useState(0); // Production-ready streak initialized to 0
 
  // Mobile active tab state to prevent scrolling and improve mobile screen layout
  const [activeTab, setActiveTab] = useState<'timeline' | 'insights'>('timeline');

  // Alarm & Dynamic Clock States
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    return localStorage.getItem('doseguard_muted') === 'true';
  });
  const [alarmVolume, setAlarmVolume] = useState<number>(() => {
    const stored = localStorage.getItem('doseguard_alarm_volume');
    return stored ? parseFloat(stored) : 0.85; // Default to 85% (boosted)
  });
  const [alarmDurationFactor, setAlarmDurationFactor] = useState<number>(() => {
    const stored = localStorage.getItem('doseguard_alarm_duration_factor');
    return stored ? parseFloat(stored) : 1.5; // Default to 1.5x longer
  });
  const [currentSystemTime, setCurrentSystemTime] = useState<string>('');
  const [ringingMedications, setRingingMedications] = useState<Medication[]>([]);
  const [dismissedMedIds, setDismissedMedIds] = useState<string[]>([]);
  const lastCheckedMinuteRef = useRef<string>('');
  const [isTestSoundActive, setIsTestSoundActive] = useState<boolean>(false);

  // Background notifications and Service Worker states
  const [notificationPermission, setNotificationPermission] = useState<string>(() => {
    return typeof Notification !== 'undefined' ? Notification.permission : 'default';
  });

  // Request browser Notification permissions
  const requestNotificationPermission = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      if (result === 'granted') {
        try {
          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.ready.then(reg => {
              try {
                reg.showNotification('DoseGuard Activated! ⏰', {
                  body: 'Background and closed-tab alarm notifications are now fully enabled.',
                  tag: 'doseguard-activation'
                });
              } catch (swError) {
                console.warn('Failed to show activation notification via Service Worker', swError);
              }
            }).catch(swReadyError => {
              console.warn('Service worker ready check failed', swReadyError);
            });
          } else {
            new Notification('DoseGuard Activated! ⏰', {
              body: 'Closed-tab alarm notifications are now fully enabled.'
            });
          }
        } catch (innerErr) {
          console.warn('Error displaying activation notification', innerErr);
        }
      }
    } catch (e) {
      console.warn('Notification permission request failed', e);
    }
  };

  // Register background alarm Service Worker on mount
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then(reg => {
          console.log('[DoseGuard] Service Worker registered successfully:', reg.scope);
        })
        .catch(err => {
          console.error('[DoseGuard] Service Worker registration failed:', err);
        });
    }
  }, []);

  // Sync data whenever medications or takenLogs change
  useEffect(() => {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'SYNC_DATA',
        medications,
        takenLogs
      });
    }
  }, [medications, takenLogs]);

  // Play custom synthesized melodic chime (fully client-side, zero dependencies)
  const playAlarmSound = (customVolume?: number, customDurationFactor?: number) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const now = audioCtx.currentTime;

      const volume = customVolume !== undefined ? customVolume : alarmVolume;
      const durationFactor = customDurationFactor !== undefined ? customDurationFactor : alarmDurationFactor;

      // Master Gain for volume control and overall output boost
      const masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(volume * 1.35, now); // Boosted further to ensure extra high volume
      masterGain.connect(audioCtx.destination);

      // Note 1: E5 (Extended duration and richer triangle wave)
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.type = 'triangle'; 
      osc1.frequency.setValueAtTime(659.25, now);
      gain1.gain.setValueAtTime(0.35, now);
      const stop1 = 1.0 * durationFactor;
      gain1.gain.exponentialRampToValueAtTime(0.001, now + stop1);
      osc1.connect(gain1);
      gain1.connect(masterGain);
      osc1.start(now);
      osc1.stop(now + stop1);

      // Note 2: A5 (Offset arpeggio, extended ring-out)
      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      osc2.type = 'sine';
      const start2 = 0.2 * durationFactor;
      const stop2 = 1.5 * durationFactor;
      osc2.frequency.setValueAtTime(880.00, now + start2);
      gain2.gain.setValueAtTime(0, now);
      gain2.gain.setValueAtTime(0.35, now + start2);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + stop2);
      osc2.connect(gain2);
      gain2.connect(masterGain);
      osc2.start(now + start2);
      osc2.stop(now + stop2);

      // Note 3: C#6 (High pitch resonance chime, extended ring-out)
      const osc3 = audioCtx.createOscillator();
      const gain3 = audioCtx.createGain();
      osc3.type = 'sine';
      const start3 = 0.4 * durationFactor;
      const stop3 = 2.2 * durationFactor;
      osc3.frequency.setValueAtTime(1109.73, now + start3);
      gain3.gain.setValueAtTime(0, now);
      gain3.gain.setValueAtTime(0.40, now + start3);
      gain3.gain.exponentialRampToValueAtTime(0.001, now + stop3);
      osc3.connect(gain3);
      gain3.connect(masterGain);
      osc3.start(now + start3);
      osc3.stop(now + stop3);

      // Note 4: E6 (Adding a fourth harmonic high tone for extra alarm presence and duration)
      const osc4 = audioCtx.createOscillator();
      const gain4 = audioCtx.createGain();
      osc4.type = 'sine';
      const start4 = 0.6 * durationFactor;
      const stop4 = 2.6 * durationFactor;
      osc4.frequency.setValueAtTime(1318.51, now + start4);
      gain4.gain.setValueAtTime(0, now);
      gain4.gain.setValueAtTime(0.30, now + start4);
      gain4.gain.exponentialRampToValueAtTime(0.001, now + stop4);
      osc4.connect(gain4);
      gain4.connect(masterGain);
      osc4.start(now + start4);
      osc4.stop(now + stop4);
    } catch (e) {
      console.warn('AudioContext failed to start or play. Interactive gesture required first.', e);
    }
  };

  // Test speaker & unmute helper
  const handleTestChime = () => {
    setIsTestSoundActive(true);
    playAlarmSound();
    setTimeout(() => setIsTestSoundActive(false), Math.max(800, Math.round(2200 * alarmDurationFactor)));
  };

  // Persistent, repeating alarm sound when medications are actively ringing
  useEffect(() => {
    if (ringingMedications.length === 0 || isMuted) return;

    // Play immediately on trigger
    playAlarmSound();

    // Set up interval to repeat the chime (proportional to duration factor, min 3s)
    const repeatInterval = Math.max(3000, Math.round(2500 * alarmDurationFactor));
    const intervalId = setInterval(() => {
      playAlarmSound();
    }, repeatInterval);

    // Automatically stop ringing after 3 minutes (180,000 ms) to avoid persistent noise but give plenty of time
    const timeoutId = setTimeout(() => {
      clearInterval(intervalId);
      // Auto-dismiss after 3 minutes
      setRingingMedications([]);
    }, 180000);

    return () => {
      clearInterval(intervalId);
      clearTimeout(timeoutId);
    };
  }, [ringingMedications.length, isMuted, alarmVolume, alarmDurationFactor]);

  // Simulate an instant alarm trigger using first medication
  const handleSimulateAlarm = () => {
    if (medications.length === 0) {
      alert('You have no medications registered! Please add at least one medication to test the active alarm panel.');
      return;
    }
    // Pick the first available medication and put it in ringing mode
    const testMed = medications[0];
    setRingingMedications(prev => {
      if (prev.some(m => m.id === testMed.id)) return prev;
      return [...prev, testMed];
    });
  };

  // Simulate a closed-tab alarm that fires 5 seconds in the future
  const handleSimulateClosedTabAlarm = () => {
    if (medications.length === 0) {
      alert('You have no medications registered! Please add a medication to test the closed-tab alarm simulation.');
      return;
    }
    const testMed = medications[0];
    alert(`🚨 Simulator Activated!\n\nTo test this, please MINIMIZE this browser or CLOSE this tab within the next 5 seconds.\n\nAt that point, your operating system will buzz you with a push notification for: ${testMed.name}!`);
    
    setTimeout(() => {
      try {
        if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
          console.warn('Notification permission not granted.');
          return;
        }

        if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then(reg => {
            try {
              reg.showNotification(`DoseGuard: ${testMed.name} Reminder! ⏰`, {
                body: `Take ${testMed.dosage} of ${testMed.name} now. (Closed-tab simulation complete!)`,
                vibrate: [200, 100, 200, 100, 200, 100, 300],
                requireInteraction: true,
                tag: `test-closed-tab-${testMed.id}`
              } as any);
            } catch (err) {
              console.error('Failed to execute showNotification on service worker', err);
            }
          }).catch(swErr => {
            console.error('Service worker ready promise rejected', swErr);
          });
        } else {
          try {
            new Notification(`DoseGuard: ${testMed.name} Reminder! ⏰`, {
              body: `Take ${testMed.dosage} of ${testMed.name} now. (Closed-tab simulation complete!)`,
              requireInteraction: true
            } as any);
          } catch (err) {
            console.error('Failed to show standard notification fallback', err);
          }
        }
      } catch (outerErr) {
        console.error('Error during simulated closed-tab alarm notification', outerErr);
      }
    }, 5000);
  };

  // Live clock updating and alarm schedule evaluator
  useEffect(() => {
    const checkAlarms = () => {
      const now = new Date();
      const hours = now.getHours();
      const minutes = now.getMinutes();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const formattedHours = String(hours % 12 || 12).padStart(2, '0');
      const formattedMinutes = String(minutes).padStart(2, '0');
      const timeString = `${formattedHours}:${formattedMinutes} ${ampm}`;
      
      setCurrentSystemTime(timeString);

      // Prevent redundant checks in the same minute
      if (timeString !== lastCheckedMinuteRef.current) {
        lastCheckedMinuteRef.current = timeString;

        // Only trigger alarms on the actual calendar "Today"
        const todayStr = getTodayDateString();
        if (selectedDate === todayStr) {
          const matchingMeds = medications.filter(med => {
            const medTimeMins = timeStringToMinutes(med.scheduledTime);
            const sysTimeMins = timeStringToMinutes(timeString);
            
            if (medTimeMins === null || sysTimeMins === null || medTimeMins !== sysTimeMins) return false;

            // Ensure not already taken today
            const isTaken = takenLogs.some(
              log => log.medicationId === med.id && log.date === todayStr
            );
            if (isTaken) return false;

            // Ensure not already dismissed
            const isDismissed = dismissedMedIds.includes(med.id);
            if (isDismissed) return false;

            return true;
          });

          if (matchingMeds.length > 0) {
            setRingingMedications(prev => {
              const prevIds = prev.map(m => m.id);
              const uniqueNew = matchingMeds.filter(m => !prevIds.includes(m.id));
              return [...prev, ...uniqueNew];
            });

            // Trigger standard browser push alert if tab is in background
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              matchingMeds.forEach(med => {
                try {
                  new Notification(`DoseGuard: Take ${med.name} ⏰`, {
                    body: `It's time to take your dose of ${med.dosage} (${med.dosageType}).`,
                    requireInteraction: true,
                    tag: `foreground-alarm-${med.id}-${todayStr}`
                  });
                } catch (notiError) {
                  console.warn('Failed to display foreground alarm notification', notiError);
                }
              });
            }
          }
        }
      }
    };

    checkAlarms();
    const timer = setInterval(checkAlarms, 3000);
    return () => clearInterval(timer);
  }, [medications, takenLogs, selectedDate, dismissedMedIds, isMuted]);

  // Load from LocalStorage on mount
  useEffect(() => {
    const storedMeds = localStorage.getItem('doseguard_user_medications');
    if (storedMeds) {
      setMedications(JSON.parse(storedMeds));
    } else {
      setMedications(DEFAULT_MEDICATIONS);
      localStorage.setItem('doseguard_user_medications', JSON.stringify(DEFAULT_MEDICATIONS));
    }

    const storedLogs = localStorage.getItem('doseguard_user_logs');
    if (storedLogs) {
      setTakenLogs(JSON.parse(storedLogs));
    } else {
      // Empty logs initially for production
      setTakenLogs([]);
      localStorage.setItem('doseguard_user_logs', JSON.stringify([]));
    }

    const storedStreak = localStorage.getItem('doseguard_user_streak');
    if (storedStreak) {
      setStreak(parseInt(storedStreak, 10));
    } else {
      localStorage.setItem('doseguard_user_streak', '0');
    }
  }, []);

  // Sync to LocalStorage on updates
  const saveMedications = (newMeds: Medication[]) => {
    setMedications(newMeds);
    localStorage.setItem('doseguard_user_medications', JSON.stringify(newMeds));
  };

  const saveLogs = (newLogs: TakenLog[]) => {
    setTakenLogs(newLogs);
    localStorage.setItem('doseguard_user_logs', JSON.stringify(newLogs));
  };

  // Add medication
  const handleAddMedication = (medData: Omit<Medication, 'id'>) => {
    const newMed: Medication = {
      ...medData,
      id: `med-custom-${Date.now()}`
    };
    const updated = [...medationsFilteredList(medications), newMed];
    saveMedications([...medications, newMed]);
  };

  // Helper to ensure lists are safe
  const medationsFilteredList = (list: Medication[]) => list || [];

  // Delete medication
  const handleDeleteMedication = (id: string) => {
    if (confirm('Are you sure you want to remove this medication from your schedule?')) {
      const updated = medications.filter(m => m.id !== id);
      saveMedications(updated);
      // Clean up its logs too
      const updatedLogs = takenLogs.filter(l => l.medicationId !== id);
      saveLogs(updatedLogs);
    }
  };

  // Toggle taken log
  const handleToggleTaken = (medicationId: string) => {
    const todayStr = selectedDate;
    const isAlreadyTaken = takenLogs.some(
      log => log.medicationId === medicationId && log.date === todayStr
    );

    if (isAlreadyTaken) {
      // Undo Taken State
      const updatedLogs = takenLogs.filter(
        log => !(log.medicationId === medicationId && log.date === todayStr)
      );
      saveLogs(updatedLogs);
    } else {
      // Mark as Taken
      // Get current local time to stamp
      const now = new Date();
      const hours = now.getHours();
      const minutes = now.getMinutes();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const formattedHours = hours % 12 || 12;
      const formattedMinutes = String(minutes).padStart(2, '0');
      const timeStr = `${String(formattedHours).padStart(2, '0')}:${formattedMinutes} ${ampm}`;

      const newLog: TakenLog = {
        id: `log-${Date.now()}`,
        medicationId,
        takenAt: timeStr,
        date: todayStr
      };
      saveLogs([...takenLogs, newLog]);
    }
  };

  // Check if a medication is taken on the selected date
  const isMedicationTaken = (medicationId: string): { taken: boolean; takenAt?: string } => {
    const log = takenLogs.find(
      l => l.medicationId === medicationId && l.date === selectedDate
    );
    return {
      taken: !!log,
      takenAt: log?.takenAt
    };
  };

  // Time block configurations
  const timeBlocks: { key: TimeBlock; label: string; icon: ReactNode; color: string; bg: string; border: string }[] = [
    { 
      key: 'Morning', 
      label: 'Morning', 
      icon: <Sun className="w-5 h-5 text-amber-500" />,
      color: 'text-amber-800',
      bg: 'bg-amber-50/70',
      border: 'border-amber-100'
    },
    { 
      key: 'Afternoon', 
      label: 'Afternoon', 
      icon: <SunMedium className="w-5 h-5 text-sky-500" />,
      color: 'text-sky-800',
      bg: 'bg-sky-50/70',
      border: 'border-sky-100'
    },
    { 
      key: 'Evening', 
      label: 'Evening', 
      icon: <Sunset className="w-5 h-5 text-orange-500" />,
      color: 'text-orange-800',
      bg: 'bg-orange-50/70',
      border: 'border-orange-100'
    },
    { 
      key: 'Night', 
      label: 'Night', 
      icon: <Moon className="w-5 h-5 text-indigo-500" />,
      color: 'text-indigo-800',
      bg: 'bg-indigo-50/70',
      border: 'border-indigo-100'
    }
  ];

  // Filter and search medications
  const filteredMedications = medications.filter(med => {
    const matchesSearch = med.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          med.dosage.toLowerCase().includes(searchQuery.toLowerCase());
    
    const { taken } = isMedicationTaken(med.id);
    if (statusFilter === 'taken') {
      return matchesSearch && taken;
    }
    if (statusFilter === 'pending') {
      return matchesSearch && !taken;
    }
    return matchesSearch;
  });

  // Calculate stats for selected date
  const medicationsForTodayCount = medications.length;
  const takenForTodayCount = medications.filter(m => isMedicationTaken(m.id).taken).length;

  // Reset demo logs
  const handleResetDemo = () => {
    if (confirm('Reset today\'s logs and restore default schedule? This will help you test the marking interactive state anew.')) {
      setMedications(DEFAULT_MEDICATIONS);
      localStorage.setItem('medication_schedule', JSON.stringify(DEFAULT_MEDICATIONS));
      
      // Keep yesterday seed logs, but clear logs for today
      const todayStr = selectedDate;
      const filtered = takenLogs.filter(l => l.date !== todayStr);
      saveLogs(filtered);
      
      setSearchQuery('');
      setStatusFilter('all');
    }
  };

  // Copy schedule summary text to clipboard
  const handleShareSchedule = () => {
    const todayObj = new Date(selectedDate);
    const dateFormatted = todayObj.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    
    let summary = `📋 Medication Adherence Log for ${dateFormatted}:\n`;
    summary += `Completion rate: ${takenForTodayCount} of ${medicationsForTodayCount} Taken (${medicationsForTodayCount > 0 ? Math.round((takenForTodayCount / medicationsForTodayCount) * 100) : 0}%)\n\n`;
    
    timeBlocks.forEach(block => {
      const blockMeds = medications.filter(m => m.timeBlock === block.key);
      if (blockMeds.length > 0) {
        summary += `🕒 ${block.key} schedule:\n`;
        blockMeds.forEach(m => {
          const { taken, takenAt } = isMedicationTaken(m.id);
          summary += `  - [${taken ? 'X' : ' '}] ${m.name} (${m.dosage}) at ${m.scheduledTime} - ${m.contextTag} ${taken ? `(Taken at ${takenAt})` : '(Pending)'}\n`;
        });
        summary += `\n`;
      }
    });

    navigator.clipboard.writeText(summary).then(() => {
      alert('Medication schedule text summary copied to clipboard! You can paste it to send to healthcare providers or caregivers.');
    }).catch(() => {
      alert('Could not copy to clipboard automatically.');
    });
  };

  return (
    <div className="h-screen w-screen bg-slate-50/50 flex flex-col font-sans overflow-hidden" id="app-root">
      {/* Primary Header */}
      <header className="bg-white border-b border-slate-200/80 shrink-0" id="main-header">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-base shadow-sm shadow-indigo-200">
              Rx
            </div>
            <div>
              <h1 className="text-base font-bold font-display text-slate-900 tracking-tight">
                DoseGuard
              </h1>
              <p className="text-[10px] text-slate-400 font-medium">Daily Medication Schedule Tracker</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Streak Indicator */}
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-100 text-orange-700 text-[10px] font-semibold" title="Consecutive days of medication logs">
              <span>🔥</span>
              <span>{streak} Day Streak</span>
            </div>

            <button
              id="header-share-btn"
              onClick={handleShareSchedule}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200/60 flex items-center gap-1 text-[11px] font-medium bg-white cursor-pointer"
              title="Copy Daily Report"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Share Report</span>
            </button>

            <button
              id="header-reset-btn"
              onClick={handleResetDemo}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200/60 flex items-center gap-1 text-[11px] font-medium bg-white cursor-pointer"
              title="Reset Demo Data"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Today</span>
            </button>

            <button
              id="header-add-med-btn"
              onClick={() => {
                setModalTimeBlock(undefined);
                setIsAddModalOpen(true);
              }}
              className="px-3 py-1.5 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-lg shadow-2xs hover:shadow-xs transition-all flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Medication
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1 min-h-0 flex flex-col relative bg-slate-50/30 overflow-hidden" id="dashboard-content">
        
        {/* Mobile Tab Bar */}
        <div className="lg:hidden flex border-b border-slate-200 bg-white shrink-0" id="mobile-tab-bar">
          <button
            onClick={() => setActiveTab('timeline')}
            className={`flex-1 py-3 text-center text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
              activeTab === 'timeline'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            📅 Timeline
          </button>
          <button
            onClick={() => setActiveTab('insights')}
            className={`flex-1 py-3 text-center text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
              activeTab === 'insights'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            💡 Insights & Guides
          </button>
        </div>

        {/* Ringing Alarm Widget Container */}
        {ringingMedications.length > 0 && (
          <div className="p-3 bg-amber-500 text-white flex items-center justify-between gap-3 shadow-md animate-pulse shrink-0 border-b border-amber-600" id="active-alarm-banner">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm animate-bounce">🔔</span>
              <div className="truncate">
                <h4 className="text-xs font-bold font-display truncate">Dose Due: {ringingMedications.map(m => m.name).join(', ')}</h4>
                <p className="text-[9px] text-amber-100 font-medium">Please mark as taken or dismiss</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => {
                  const ids = ringingMedications.map(m => m.id);
                  setDismissedMedIds(prev => [...prev, ...ids]);
                  setRingingMedications([]);
                }}
                className="px-2.5 py-1 text-[10px] font-bold bg-amber-600/50 hover:bg-amber-600/85 text-white rounded-md transition-colors"
              >
                Snooze
              </button>
              <button
                onClick={() => {
                  const now = new Date();
                  const hours = now.getHours();
                  const minutes = now.getMinutes();
                  const ampm = hours >= 12 ? 'PM' : 'AM';
                  const formattedHours = hours % 12 || 12;
                  const formattedMinutes = String(minutes).padStart(2, '0');
                  const timeStr = `${String(formattedHours).padStart(2, '0')}:${formattedMinutes} ${ampm}`;

                  const newLogs: TakenLog[] = [];
                  const todayStr = selectedDate;

                  ringingMedications.forEach(med => {
                    const isAlreadyTaken = takenLogs.some(
                      log => log.medicationId === med.id && log.date === todayStr
                    );
                    if (!isAlreadyTaken) {
                      newLogs.push({
                        id: `log-alarm-${Date.now()}-${med.id}`,
                        medicationId: med.id,
                        takenAt: timeStr,
                        date: todayStr
                      });
                    }
                  });

                  if (newLogs.length > 0) {
                    saveLogs([...takenLogs, ...newLogs]);
                    const nextStreak = streak + 1;
                    setStreak(nextStreak);
                    localStorage.setItem('doseguard_user_streak', String(nextStreak));
                  }
                  setRingingMedications([]);
                }}
                className="px-2.5 py-1 text-[10px] font-bold bg-white text-amber-700 hover:bg-slate-100 rounded-md transition-all shadow-xs flex items-center gap-0.5"
              >
                Take All
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 min-h-0 p-4 sm:p-5 overflow-hidden" id="dashboard-columns-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full min-h-0 items-stretch">
            
            {/* Left Column (Adherence Insights, Dates, Filter Tools) */}
            <section 
              className={`lg:col-span-5 space-y-4 overflow-y-auto h-full pr-1 shrink-0 ${
                activeTab === 'insights' ? 'block' : 'hidden lg:block'
              }`} 
              id="dashboard-insights"
            >
              {/* Calendar Widget */}
              <DatePicker 
                selectedDate={selectedDate} 
                onSelectDate={(date) => setSelectedDate(date)} 
              />

              {/* Adherence Rate Circular Progress */}
              <ProgressRing 
                takenCount={takenForTodayCount} 
                totalCount={medicationsForTodayCount} 
              />

              {/* Background & Closed-Tab Alarms Setup Card with Interactive Customization Controls */}
              <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-100 space-y-3" id="pwa-closed-tab-alarm-card">
                <div className="flex items-center gap-2">
                  <span className="text-base">⏰</span>
                  <h3 className="text-xs font-bold font-display text-slate-800">Background & Closed-Tab Alarms</h3>
                </div>
                
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Enable our background service to trigger <strong>push notifications</strong> even when this tab is closed or minimized!
                </p>

                {notificationPermission === 'default' && (
                  <div className="bg-indigo-50 border border-indigo-100/80 rounded-xl p-3 space-y-2">
                    <p className="text-[10px] text-indigo-800 leading-normal font-medium">
                      Allow permissions so DoseGuard can wake up your device with buzz alerts at scheduled medication times.
                    </p>
                    <button
                      id="enable-background-buzzers-btn"
                      onClick={requestNotificationPermission}
                      className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] rounded-lg transition-all shadow-xs hover:shadow-md cursor-pointer flex items-center justify-center gap-1"
                    >
                      <span>🔔</span>
                      <span>Allow Background Alerts</span>
                    </button>
                  </div>
                )}

                {notificationPermission === 'denied' && (
                  <div className="bg-rose-50 border border-rose-100 rounded-xl p-3 space-y-1">
                    <h4 className="text-[10px] font-bold text-rose-800 flex items-center gap-1">
                      <span>⚠️</span>
                      <span>Alarms Blocked by Browser</span>
                    </h4>
                    <p className="text-[10px] text-rose-700 leading-relaxed">
                      Enable <strong>Notifications</strong> permission in your browser address bar to allow background alerts.
                    </p>
                  </div>
                )}

                {notificationPermission === 'granted' && (
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-bold text-emerald-800 flex items-center gap-1">
                        <span>✅</span>
                        <span>Background Alerts Active</span>
                      </h4>
                    </div>
                    <p className="text-[10px] text-emerald-700 leading-relaxed">
                      System-level alerts authorized! Device will buzz at scheduled medication times even if you close this tab.
                    </p>
                  </div>
                )}

                {/* Custom Alarm Controls for Volume & Duration */}
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-3 mt-2" id="alarm-sound-customizer">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-700 flex items-center gap-1">
                      <span>🔊</span>
                      <span>Alarm Configurator</span>
                    </span>
                    <button
                      id="test-chime-custom-btn"
                      onClick={handleTestChime}
                      disabled={isTestSoundActive}
                      className={`px-2 py-0.5 rounded text-[9px] font-bold cursor-pointer transition-all ${
                        isTestSoundActive 
                          ? 'bg-amber-100 text-amber-800 animate-pulse' 
                          : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
                      }`}
                    >
                      {isTestSoundActive ? '🔔 Playing...' : '⚡ Test Chime'}
                    </button>
                  </div>

                  {/* Volume Slider */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[9px] text-slate-500 font-medium">
                      <span>Volume Level: {Math.round(alarmVolume * 100)}%</span>
                      <span className="text-indigo-600 font-bold">
                        {alarmVolume >= 0.8 ? 'Amplified 🔥' : alarmVolume >= 0.5 ? 'Medium' : 'Soft'}
                      </span>
                    </div>
                    <input
                      id="alarm-volume-range"
                      type="range"
                      min="0.1"
                      max="1.0"
                      step="0.05"
                      value={alarmVolume}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setAlarmVolume(val);
                        localStorage.setItem('doseguard_alarm_volume', String(val));
                        // Play a quick test note to demo the volume change
                        playAlarmSound(val, 0.6);
                      }}
                      className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-hidden"
                    />
                  </div>

                  {/* Duration Slider */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[9px] text-slate-500 font-medium">
                      <span>Ringing Duration: {Math.round(alarmDurationFactor * 100)}%</span>
                      <span className="text-indigo-600 font-bold">
                        {alarmDurationFactor >= 1.8 ? 'Max Ring ⏰' : alarmDurationFactor >= 1.2 ? 'Extended' : 'Standard'}
                      </span>
                    </div>
                    <input
                      id="alarm-duration-range"
                      type="range"
                      min="0.5"
                      max="2.5"
                      step="0.1"
                      value={alarmDurationFactor}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setAlarmDurationFactor(val);
                        localStorage.setItem('doseguard_alarm_duration_factor', String(val));
                      }}
                      className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-hidden"
                    />
                  </div>

                  {/* Active Mute and Manual Simulation buttons */}
                  <div className="flex gap-1.5 pt-1.5 border-t border-slate-200/60">
                    <button
                      id="alarm-mute-toggle-btn"
                      onClick={() => {
                        const newVal = !isMuted;
                        setIsMuted(newVal);
                        localStorage.setItem('doseguard_muted', String(newVal));
                      }}
                      className={`flex-1 py-1 px-2 rounded-lg text-[9px] font-bold cursor-pointer transition-all flex items-center justify-center gap-1 ${
                        isMuted 
                          ? 'bg-rose-50 border border-rose-100 text-rose-700' 
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      <span>{isMuted ? '🔇 Muted' : '🔊 Sound On'}</span>
                    </button>

                    <button
                      id="manual-sim-alarm-btn"
                      onClick={handleSimulateAlarm}
                      className="flex-1 py-1 px-2 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[9px] font-bold cursor-pointer transition-all flex items-center justify-center gap-1"
                      title="Test alarm alert screen"
                    >
                      <span>🚨 Test Alarm</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Filter and Search Container */}
              <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-100 space-y-3" id="search-filter-card">
                <h3 className="text-xs font-bold font-display text-slate-800">Search & Filter Schedule</h3>
                
                {/* Search Bar */}
                <div className="relative">
                  <input
                    id="search-input"
                    type="text"
                    placeholder="Search medicine, dosage..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-[11px] focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 placeholder:text-slate-400 transition-all font-sans"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                </div>

                {/* Status Filter Tabs */}
                <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-50 rounded-lg border border-slate-200/50 shrink-0">
                  {(['all', 'pending', 'taken'] as const).map((filter) => (
                    <button
                      id={`filter-btn-${filter}`}
                      key={filter}
                      onClick={() => setStatusFilter(filter)}
                      className={`text-center py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        statusFilter === filter
                          ? 'bg-white text-indigo-600 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {filter === 'all' ? 'All' : filter === 'pending' ? 'Pending' : 'Taken'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Medicine Information & Guidelines Card */}
              <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-100 space-y-4" id="clinical-purpose-card">
                <div>
                  <h3 className="text-xs font-bold font-display text-slate-800 flex items-center gap-1.5">
                    <span>💊</span>
                    Medicine Guidelines
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                    Safety rules and intake instructions for taken medications.
                  </p>
                </div>

                {/* Dynamic Taken Medicine List */}
                <div className="space-y-3">
                  {medications.filter(med => 
                    takenLogs.some(log => log.medicationId === med.id && log.date === selectedDate)
                  ).length === 0 ? (
                    <div className="bg-slate-50 rounded-xl p-4 border border-dashed border-slate-200 text-center space-y-1">
                      <span className="text-xl block animate-pulse">🥪</span>
                      <h4 className="text-[10px] font-bold text-slate-700">No Taken Medicine</h4>
                      <p className="text-[10px] text-slate-400 leading-normal max-w-xs mx-auto">
                        Mark a medication as <strong>"Taken"</strong> to display its safety guidelines.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                      {medications.filter(med => 
                        takenLogs.some(log => log.medicationId === med.id && log.date === selectedDate)
                      ).map(med => {
                        const log = takenLogs.find(l => l.medicationId === med.id && l.date === selectedDate);
                        const typeInsight = MEDICINE_TYPE_INSIGHTS[med.dosageType] || { generalTip: "Maintain standard sanitary procedures.", clinicalPharmacology: "Standard therapeutic guidelines apply." };
                        const contextInsight = CONTEXT_INSIGHTS[med.contextTag] || { generalTip: "Follow prescriber advice.", clinicalPharmacology: "Monitor serum therapeutic range." };
                        
                        return (
                          <div key={med.id} className="bg-slate-50/75 rounded-xl p-3 border border-slate-100 space-y-2 hover:border-indigo-100 transition-all">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded bg-indigo-50 border border-indigo-100/50 flex items-center justify-center">
                                  <MedicationIcon type={med.dosageType} className="w-3.5 h-3.5 text-indigo-600" />
                                </div>
                                <div>
                                  <h4 className="text-[10px] font-bold text-slate-800">{med.name}</h4>
                                  <p className="text-[9px] text-slate-400">
                                    {med.dosage} • {med.dosageType}
                                  </p>
                                </div>
                              </div>
                              <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded-full">
                                ✓ Taken {log?.takenAt ? `@ ${log.takenAt}` : ''}
                              </span>
                            </div>

                            {/* Guidelines content */}
                            <div className="space-y-1.5 pt-1.5 border-t border-slate-100 text-[10px] text-slate-500 leading-relaxed">
                              <div>
                                <strong className="text-slate-600 font-medium">Context ({med.contextTag}):</strong> {contextInsight.generalTip}
                              </div>
                              <div>
                                <strong className="text-slate-600 font-medium">Protocol ({med.dosageType}):</strong> {typeInsight.generalTip}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Right Column (Chronological Schedule Grid) */}
            <section 
              className={`lg:col-span-7 space-y-4 overflow-y-auto h-full pr-1 pb-12 shrink-0 ${
                activeTab === 'timeline' ? 'block' : 'hidden lg:block'
              }`} 
              id="schedule-timeline"
            >
              
              <div className="flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-sm font-bold font-display text-slate-900 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-indigo-600" />
                    Today's Timeline
                  </h2>
                  <p className="text-[10px] text-slate-400">Chronologically organized medication groups.</p>
                </div>

                <span className="text-[10px] font-medium text-slate-500 font-mono bg-white px-2 py-0.5 rounded-full border border-slate-200">
                  {filteredMedications.length} items
                </span>
              </div>

              {/* Render Time Blocks */}
              {timeBlocks.map((block) => {
                const blockMeds = filteredMedications.filter(med => med.timeBlock === block.key);
                
                return (
                  <div 
                    id={`time-block-group-${block.key.toLowerCase()}`}
                    key={block.key} 
                    className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden transition-all duration-300"
                  >
                    {/* Block Header */}
                    <div className={`px-4 py-3 border-b border-slate-100 flex items-center justify-between ${block.bg}`}>
                      <div className="flex items-center gap-2">
                        <div className="p-1 rounded-md bg-white shadow-xs">
                          {block.icon}
                        </div>
                        <div>
                          <h3 className={`text-xs font-bold font-display ${block.color}`}>
                            {block.label} Doses
                          </h3>
                          <p className="text-[9px] text-slate-400 font-medium">
                            {block.key === 'Morning' && '6:00 AM – 12:00 PM'}
                            {block.key === 'Afternoon' && '12:00 PM – 5:00 PM'}
                            {block.key === 'Evening' && '5:00 PM – 9:00 PM'}
                            {block.key === 'Night' && '9:00 PM – 6:00 AM'}
                          </p>
                        </div>
                      </div>

                      <button
                        id={`add-btn-block-${block.key.toLowerCase()}`}
                        onClick={() => {
                          setModalTimeBlock(block.key);
                          setIsAddModalOpen(true);
                        }}
                        className="text-[10px] font-semibold px-2 py-1 text-slate-600 hover:text-indigo-600 bg-white hover:bg-slate-50 rounded-lg transition-colors border border-slate-200/60 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Add
                      </button>
                    </div>

                    {/* Block Medication List */}
                    <div className="divide-y divide-slate-100">
                      {blockMeds.length > 0 ? (
                        blockMeds.map((med) => {
                          const { taken, takenAt } = isMedicationTaken(med.id);
                          
                          return (
                            <div 
                              id={`medication-card-${med.id}`}
                              key={med.id}
                              className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all duration-300 ${
                                taken 
                                  ? 'bg-emerald-50/20 opacity-70' 
                                  : 'hover:bg-slate-50/50'
                              }`}
                            >
                              {/* Medication Info & Badges */}
                              <div className="flex items-start gap-3 max-w-lg">
                                <div className={`p-2 rounded-xl bg-slate-50 border border-slate-100 flex-shrink-0 mt-0.5 ${taken ? 'bg-emerald-50/50 border-emerald-100' : ''}`}>
                                  <MedicationIcon type={med.dosageType} className="w-5 h-5" />
                                </div>

                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <h4 className={`text-sm font-bold font-display ${taken ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                                      {med.name}
                                    </h4>
                                    
                                    {/* Context intake Tag */}
                                    <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                                      med.contextTag === 'Before Food' 
                                        ? 'bg-amber-50 text-amber-700 border border-amber-100/80' 
                                        : med.contextTag === 'After Food'
                                        ? 'bg-blue-50 text-blue-700 border border-blue-100/80'
                                        : med.contextTag === 'With Food'
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100/80'
                                        : med.contextTag === 'Empty Stomach'
                                        ? 'bg-rose-50 text-rose-700 border border-rose-100/80'
                                        : 'bg-slate-50 text-slate-600 border border-slate-100'
                                    }`}>
                                      {med.contextTag}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-x-2 text-[10px] text-slate-400">
                                    <span className="font-bold text-slate-700 font-mono bg-slate-100 px-1 py-0.2 rounded-sm">
                                      {med.dosage}
                                    </span>
                                    <span className="flex items-center gap-1 font-medium">
                                      Scheduled: <strong className="text-slate-600 font-mono">{med.scheduledTime}</strong>
                                    </span>
                                  </div>

                                  {med.instructions && (
                                    <p className="text-[10px] text-slate-400 italic leading-relaxed mt-0.5">
                                      Note: {med.instructions}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Action buttons */}
                              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                                {med.isCustom && (
                                  <button
                                    id={`delete-med-btn-${med.id}`}
                                    onClick={() => handleDeleteMedication(med.id)}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                    title="Delete custom medicine"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                {taken ? (
                                  <div className="flex items-center gap-1.5">
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded bg-emerald-500 text-white shadow-2xs">
                                      <Check className="w-3.5 h-3.5 stroke-[3px]" />
                                      {takenAt}
                                    </span>
                                    <button
                                      id={`undo-med-btn-${med.id}`}
                                      onClick={() => handleToggleTaken(med.id)}
                                      className="text-[10px] font-semibold text-slate-400 hover:text-slate-600 underline px-1 py-0.5 transition-colors cursor-pointer"
                                    >
                                      Undo
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    id={`mark-taken-btn-${med.id}`}
                                    onClick={() => handleToggleTaken(med.id)}
                                    className="px-2.5 py-1.5 text-[10px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-600 hover:text-white border border-indigo-200/30 rounded-lg transition-all cursor-pointer flex items-center gap-1"
                                  >
                                    <Check className="w-3.5 h-3.5 stroke-[2.5px]" />
                                    Mark Taken
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="p-4 text-center text-slate-400 text-[10px] flex flex-col items-center justify-center gap-1">
                          <HelpCircle className="w-4 h-4 text-slate-300" />
                          <span>No doses matching filters.</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>

          </div>
        </div>
      </main>

      {/* Embedded Log Activity Tracker Footer */}
      <footer className="bg-white border-t border-slate-200 py-3 px-4 shrink-0" id="app-footer">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-[10px] text-slate-400 font-mono">
          <span>Rx Daily Planner.</span>
          <span>DoseGuard Healthcare Systems © 2026</span>
        </div>
      </footer>

      {/* Add Medication slideover modal */}
      <AddMedicationModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddMedication}
      />
    </div>
  );
}
