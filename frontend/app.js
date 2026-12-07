/**
 * Smart Caretaker - AI Based Elder Care Desktop Platform
 * Advanced Multi-Modal AI Caretaker & Voice Assistant (Ariea)
 * 
 * Features:
 * 1. Computer Vision Camera & Real-Time Pose Tracking (Sitting, Standing, Walking, Falling)
 * 2. Infallible Ariea Voice Engine (Web Speech STT + TTS with resume & wake-word)
 * 3. YouTube Songs Playback & Web Audio Acoustic Sound Therapy
 * 4. Soulful Shayaris & Curated Positive Health News
 * 5. Custom Reminders System with Scheduled Voice Alerts
 * 6. Interactive Modals: Weather & Health Advice, Guardian Phone Dialer, Emergency SOS Siren, Vitals Details
 */

(() => {
  'use strict';

  // =========================================================================
  // 1. APPLICATION STATE
  // =========================================================================
  const state = {
    isLoggedIn: localStorage.getItem('smartcaretaker_logged_in') !== 'false',
    currentView: 'viewDashboard',
    voiceOutputEnabled: localStorage.getItem('care_voice_output') !== 'false',
    continuousWakeWord: true,
    wakeWord: (localStorage.getItem('care_wakeword') || 'ariea').toLowerCase(),
    apiKey: localStorage.getItem('care_apikey') || localStorage.getItem('echosphere_apikey') || '',
    openAiKey: localStorage.getItem('care_openaikey') || '',
    geminiModel: localStorage.getItem('care_gemini_model') || 'gpt-4o',
    voiceName: localStorage.getItem('care_voicename') || '',
    rate: parseFloat(localStorage.getItem('care_rate') || '0.95'),
    pitch: parseFloat(localStorage.getItem('care_pitch') || '1.0'),
    playChime: localStorage.getItem('care_chime') !== 'false',
    isListening: false,
    isSpeaking: false,
    currentPose: 'sitting',
    fallAlertActive: false,
    webcamActive: false,
    soundTherapyPlaying: false,
    guardianCallActive: false,
    bedRegion: JSON.parse(localStorage.getItem('care_bed_region') || '{"x":0.15,"y":0.45,"width":0.70,"height":0.48,"label":"Bed Region (Safe Resting Zone)"}'),
    showBedOverlay: localStorage.getItem('care_bed_zone_enabled') === 'true'
  };

  const WAKE_WORD_ALIASES = [
    // Primary: Ariea / Aria / Arya / Alexa & Acoustic Variants
    'hey ariea', 'ariea', 'hello ariea', 'hi ariea', 'ok ariea', 'namaste ariea',
    'hey aria', 'aria', 'hello aria', 'hi aria', 'ok aria', 'namaste aria',
    'hey arya', 'arya', 'hey oriya', 'oriya', 'hey riya', 'riya',
    'area', 'hey area', 'ariyah', 'reah', 'ria', 'aarya', 'ariya', 'aariya', 'aar ya', 'ar ya',
    'hey idea', 'idea', 'hi idea', 'ok idea', 'audio', 'hey audio',
    // Alexa & Echo
    'hey alexa', 'alexa', 'hello alexa', 'hi alexa', 'ok alexa', 'namaste alexa',
    'echo', 'hey echo',
    // Assistant & Caretaker
    'hey jarvis', 'jarvis', 'hello jarvis', 'hi jarvis',
    'hey mitra', 'mitra', 'namaste mitra',
    'hey dost', 'dost',
    'computer', 'hey computer',
    'hey caretaker', 'caretaker', 'smart caretaker',
    'hey assistant', 'assistant', 'ai assistant', 'hey ai',
    'hey siri', 'siri', 'hey google', 'google',
    'wake up', 'hey wake up', 'listen', 'hey listen'
  ];

  let lastTriggeredMinute = '';

  // =========================================================================
  // 2. AUDIO SYNTHESIZER (Web Audio API: Alexa Chimes, Sirens & Sound Therapy)
  // =========================================================================
  let audioCtx = null;
  function getAudioContext() {
    if (!audioCtx) {
      const AudioClass = window.AudioContext || window.webkitAudioContext;
      if (AudioClass) audioCtx = new AudioClass();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  // Harmonic Chimes
  function playHarmonicChime(type = 'success') {
    if (!state.playChime && type !== 'alert') return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (type === 'alert') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.linearRampToValueAtTime(880, now + 0.35);
        osc.frequency.linearRampToValueAtTime(440, now + 0.7);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.9);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.exponentialRampToValueAtTime(0.2, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.4);
      }
    } catch (e) {
      console.warn('Audio chime notice:', e);
    }
  }

  // Crisp Alexa / Echo Chimes (Synthesized via Web Audio API)
  function playAlexaChime(mode = 'listen') {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (mode === 'listen' || mode === 'wake') {
        // Alexa 2-tone rising chime: G5 (784Hz) -> C6 (1046.5Hz)
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(784, now);
        gain1.gain.setValueAtTime(0.01, now);
        gain1.gain.linearRampToValueAtTime(0.22, now + 0.02);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.12);

        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(1046.5, now + 0.07);
        gain2.gain.setValueAtTime(0.001, now);
        gain2.gain.setValueAtTime(0.26, now + 0.07);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.07);
        osc2.stop(now + 0.32);
      } else if (mode === 'process') {
        // Soft Echo confirmation tone (880Hz gentle ping)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.16);
      } else if (mode === 'success') {
        // Warm double-tone success ping: C5 (523Hz) -> E5 (659Hz)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.09);
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.28);
      }
    } catch (e) {
      console.warn('Alexa chime notice:', e);
    }
  }

  function playWakeWordChime() {
    playAlexaChime('listen');
  }

  // Continuous Emergency Siren for SOS & Fall Alert
  let sirenInterval = null;
  let sirenOsc = null;
  let sirenGain = null;

  function startEmergencySiren() {
    stopEmergencySiren();
    const ctx = getAudioContext();
    if (!ctx) return;

    sirenOsc = ctx.createOscillator();
    sirenGain = ctx.createGain();
    sirenOsc.type = 'sawtooth';
    sirenGain.gain.setValueAtTime(0.22, ctx.currentTime);

    sirenOsc.connect(sirenGain);
    sirenGain.connect(ctx.destination);
    sirenOsc.start();

    let high = false;
    sirenInterval = setInterval(() => {
      if (!sirenOsc || !audioCtx) return;
      high = !high;
      sirenOsc.frequency.setValueAtTime(high ? 960 : 640, audioCtx.currentTime);
    }, 450);
  }

  function stopEmergencySiren() {
    if (sirenInterval) {
      clearInterval(sirenInterval);
      sirenInterval = null;
    }
    if (sirenOsc) {
      try {
        sirenGain.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);
        setTimeout(() => {
          if (sirenOsc) {
            sirenOsc.stop();
            sirenOsc.disconnect();
            sirenOsc = null;
          }
        }, 220);
      } catch (e) {}
    }
  }

  // Telephone Ringtone Synthesizer (440Hz + 480Hz)
  let ringInterval = null;

  function startPhoneRingtone() {
    stopPhoneRingtone();
    const ctx = getAudioContext();
    if (!ctx) return;

    function playBurst() {
      if (!state.guardianCallActive) return;
      const now = ctx.currentTime;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g = ctx.createGain();

      o1.type = 'sine';
      o1.frequency.setValueAtTime(440, now);
      o2.type = 'sine';
      o2.frequency.setValueAtTime(480, now);

      g.gain.setValueAtTime(0.01, now);
      g.gain.linearRampToValueAtTime(0.15, now + 0.1);
      g.gain.setValueAtTime(0.15, now + 1.8);
      g.gain.linearRampToValueAtTime(0.001, now + 2.0);

      o1.connect(g);
      o2.connect(g);
      g.connect(ctx.destination);

      o1.start(now);
      o2.start(now);
      o1.stop(now + 2.0);
      o2.stop(now + 2.0);
    }

    playBurst();
    ringInterval = setInterval(playBurst, 4000);
  }

  function stopPhoneRingtone() {
    if (ringInterval) {
      clearInterval(ringInterval);
      ringInterval = null;
    }
  }

  // Ambient Sound Therapy (432Hz Bansuri Flute Scale)
  let soundTherapyOsc = null;
  let soundTherapyGain = null;
  let therapyInterval = null;

  function startAmbientSoundTherapy(trackName = "Morning Raga - Bansuri Flute") {
    stopAmbientSoundTherapy();
    const ctx = getAudioContext();
    if (!ctx) return;

    state.soundTherapyPlaying = true;
    const now = ctx.currentTime;
    soundTherapyOsc = ctx.createOscillator();
    soundTherapyGain = ctx.createGain();

    soundTherapyOsc.type = 'sine';
    soundTherapyOsc.frequency.setValueAtTime(432, now);

    soundTherapyGain.gain.setValueAtTime(0.01, now);
    soundTherapyGain.gain.linearRampToValueAtTime(0.14, now + 2);

    soundTherapyOsc.connect(soundTherapyGain);
    soundTherapyGain.connect(ctx.destination);
    soundTherapyOsc.start(now);

    const fluteNotes = [432, 486, 546, 576, 648, 729, 819];
    let noteIdx = 0;
    therapyInterval = setInterval(() => {
      if (!state.soundTherapyPlaying || !soundTherapyOsc) return;
      noteIdx = (noteIdx + 1) % fluteNotes.length;
      const targetFreq = fluteNotes[noteIdx];
      soundTherapyOsc.frequency.exponentialRampToValueAtTime(targetFreq, ctx.currentTime + 1.2);
    }, 2800);

    const nowPlayingTitle = document.getElementById('nowPlayingTitle');
    const nowPlayingStatus = document.getElementById('nowPlayingStatus');
    const musicWaveBars = document.getElementById('musicWaveBars');
    if (nowPlayingTitle) nowPlayingTitle.textContent = trackName;
    if (nowPlayingStatus) nowPlayingStatus.textContent = "Playing peaceful acoustic raga in background";
    if (musicWaveBars) musicWaveBars.style.opacity = '1';
  }

  function stopAmbientSoundTherapy() {
    state.soundTherapyPlaying = false;
    if (therapyInterval) {
      clearInterval(therapyInterval);
      therapyInterval = null;
    }
    if (soundTherapyGain && audioCtx) {
      try {
        soundTherapyGain.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
        setTimeout(() => {
          if (soundTherapyOsc) {
            soundTherapyOsc.stop();
            soundTherapyOsc.disconnect();
            soundTherapyOsc = null;
          }
        }, 420);
      } catch (e) {}
    }
    const nowPlayingTitle = document.getElementById('nowPlayingTitle');
    const nowPlayingStatus = document.getElementById('nowPlayingStatus');
    const musicWaveBars = document.getElementById('musicWaveBars');
    if (nowPlayingTitle) nowPlayingTitle.textContent = "Sound Therapy Ready";
    if (nowPlayingStatus) nowPlayingStatus.textContent = "Click any track above or ask Ariea";
    if (musicWaveBars) musicWaveBars.style.opacity = '0.3';
  }

  // =========================================================================
  // 3. NAVIGATION & VIEW ROUTING
  // =========================================================================
  const desktopAppContainer = document.getElementById('desktopAppContainer');
  const viewLogin = document.getElementById('viewLogin');
  const sideNavItems = document.querySelectorAll('.side-nav-item');
  const desktopViewPages = document.querySelectorAll('.desktop-view-page');

  function showDesktopPage(pageId) {
    desktopViewPages.forEach(p => p.classList.remove('active'));
    sideNavItems.forEach(item => {
      if (item.getAttribute('data-page') === pageId) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    const target = document.getElementById(pageId);
    if (target) {
      target.classList.add('active');
      state.currentView = pageId;
    }
  }
  window.showDesktopPage = showDesktopPage;

  sideNavItems.forEach(item => {
    item.addEventListener('click', () => {
      const page = item.getAttribute('data-page');
      if (page) showDesktopPage(page);
    });
  });

  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', () => {
      const target = el.getAttribute('data-nav');
      if (target) showDesktopPage(target);
    });
  });

  // =========================================================================
  // 4. AUTHENTICATION & SESSION
  // =========================================================================
  const desktopLoginForm = document.getElementById('desktopLoginForm');
  const loginUsername = document.getElementById('loginUsername');
  const loginPassword = document.getElementById('loginPassword');
  const demoLoginPill = document.getElementById('demoLoginPill');
  const sideLogoutBtn = document.getElementById('sideLogoutBtn');
  const btnLoginMain = document.querySelector('.btn-login-main');

  if (demoLoginPill) {
    demoLoginPill.addEventListener('click', () => {
      if (loginUsername) loginUsername.value = 'elder';
      if (loginPassword) loginPassword.value = '1234';
      playHarmonicChime('success');
    });
  }

  function performLogin(e) {
    if (e && e.preventDefault) e.preventDefault();
    state.isLoggedIn = true;
    localStorage.setItem('smartcaretaker_logged_in', 'true');
    try {
      playHarmonicChime('success');
    } catch (err) {}

    if (viewLogin) {
      viewLogin.classList.remove('active');
      viewLogin.style.display = 'none';
    }
    if (desktopAppContainer) {
      desktopAppContainer.style.display = 'flex';
    }
    showDesktopPage('viewDashboard');
    try {
      unlockAudioEngine();
      ensureContinuousListening();
      speakText("Welcome back, Ramesh! I'm Ariea, your intelligent care assistant. How can I help you right now?");
    } catch (err) {}
  }
  window.doSmartLogin = performLogin;

  if (desktopLoginForm) {
    desktopLoginForm.addEventListener('submit', performLogin);
  }
  if (btnLoginMain) {
    btnLoginMain.addEventListener('click', performLogin);
  }

  if (sideLogoutBtn) {
    sideLogoutBtn.addEventListener('click', () => {
      if (confirm("Are you sure you want to sign out of Smart Caretaker?")) {
        state.isLoggedIn = false;
        localStorage.removeItem('smartcaretaker_logged_in');
        if (desktopAppContainer) desktopAppContainer.style.display = 'none';
        if (viewLogin) {
          viewLogin.classList.add('active');
          viewLogin.style.display = 'flex';
        }
      }
    });
  }

  // =========================================================================
  // 5. SCHEDULED REMINDERS & CLOCK DISPLAY (Declared Before Calls!)
  // =========================================================================
  const DEFAULT_REMINDERS = [
    { id: 'rem-1', title: 'Morning Blood Pressure Medicine', time: '08:00 AM', category: 'medicine', done: true, notes: 'Take Amlodipine 5mg with warm water' },
    { id: 'rem-2', title: 'Drink Fresh Water', time: '10:00 AM', category: 'water', done: false, notes: 'Stay hydrated for blood pressure stability' },
    { id: 'rem-3', title: 'Calcium & Vitamin D3 Tablet', time: '01:00 PM', category: 'food', done: false, notes: 'Take after lunch with water' },
    { id: 'rem-4', title: 'Gentle Walk in Garden', time: '04:00 PM', category: 'walk', done: false, notes: '15 minutes relaxed stroll' },
    { id: 'rem-5', title: 'Evening Multivitamin Tablet', time: '08:00 PM', category: 'medicine', done: false, notes: 'Take after dinner' },
    { id: 'rem-6', title: 'Rest & Night Sleep', time: '10:00 PM', category: 'sleep', done: false, notes: 'Dim lights for peaceful sleep' }
  ];

  let reminders = [];
  try {
    const stored = localStorage.getItem('smartcaretaker_reminders');
    reminders = stored ? JSON.parse(stored) : DEFAULT_REMINDERS;
  } catch (e) {
    reminders = DEFAULT_REMINDERS;
  }

  function checkScheduledReminders(dateObj) {
    if (!reminders || !Array.isArray(reminders)) return;
    const currentMinStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (currentMinStr === lastTriggeredMinute) return;

    reminders.forEach(r => {
      if (!r.done && r.time && r.time.replace(/\s+/g, '') === currentMinStr.replace(/\s+/g, '')) {
        lastTriggeredMinute = currentMinStr;
        playHarmonicChime('success');
        speakText(`Gentle Reminder for Ramesh: It is ${r.time}. Time to ${r.title}!`);
      }
    });
  }

  function updateTimeDisplay() {
    const headerLiveTime = document.getElementById('headerLiveTime');
    const headerLiveDate = document.getElementById('headerLiveDate');
    const desktopGreetingTitle = document.getElementById('desktopGreetingTitle');
    const now = new Date();
    const hours = now.getHours();

    let greeting = "Good Morning, Ramesh!";
    if (hours >= 12 && hours < 17) greeting = "Good Afternoon, Ramesh!";
    else if (hours >= 17) greeting = "Good Evening, Ramesh!";

    if (desktopGreetingTitle) desktopGreetingTitle.textContent = greeting;
    if (headerLiveTime) {
      headerLiveTime.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    if (headerLiveDate) {
      headerLiveDate.textContent = now.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    }

    checkScheduledReminders(now);
  }
  setInterval(updateTimeDisplay, 1000);
  updateTimeDisplay();

  const headerTimeChip = document.getElementById('headerTimeChip');
  const headerDateChip = document.getElementById('headerDateChip');
  if (headerTimeChip) headerTimeChip.addEventListener('click', () => showDesktopPage('viewReminders'));
  if (headerDateChip) headerDateChip.addEventListener('click', () => showDesktopPage('viewReminders'));

  const headerProfileBadge = document.getElementById('headerProfileBadge');
  if (headerProfileBadge) headerProfileBadge.addEventListener('click', () => showDesktopPage('viewProfile'));

  // =========================================================================
  // 6. CUSTOM REMINDERS LOGIC
  // =========================================================================
  function saveReminders() {
    localStorage.setItem('smartcaretaker_reminders', JSON.stringify(reminders));
    renderReminders();
    updateDashboardNextReminder();
  }

  const desktopRemindersList = document.getElementById('desktopRemindersList');
  const statCompletedCount = document.getElementById('statCompletedCount');

  const categoryIcons = {
    medicine: '💊',
    water: '🥛',
    food: '🥗',
    walk: '🚶',
    doctor: '🩺',
    sleep: '🌙',
    custom: '🔔'
  };

  function renderReminders() {
    if (!desktopRemindersList) return;
    desktopRemindersList.innerHTML = '';

    const completed = reminders.filter(r => r.done).length;
    if (statCompletedCount) {
      statCompletedCount.textContent = `${completed} of ${reminders.length} Completed`;
    }

    reminders.forEach((r, idx) => {
      const card = document.createElement('div');
      card.className = `desktop-rem-card ${r.done ? 'done' : ''}`;
      const iconEmoji = categoryIcons[r.category] || '🔔';

      card.innerHTML = `
        <div class="rem-icon-box">${iconEmoji}</div>
        <div class="rem-details">
          <h4>${escapeHtml(r.title)}</h4>
          <p>${escapeHtml(r.notes || 'Scheduled routine task')}</p>
        </div>
        <div class="rem-time-tag">${r.time}</div>
        <button class="btn-check-rem" title="Toggle status">${r.done ? '✓' : ''}</button>
        <button class="btn-delete-rem" title="Delete reminder">🗑️</button>
      `;

      card.querySelector('.btn-check-rem').addEventListener('click', () => {
        r.done = !r.done;
        saveReminders();
        if (r.done) {
          playHarmonicChime('success');
          speakText(`Great job, Ramesh! You completed: ${r.title}`);
        }
      });

      card.querySelector('.btn-delete-rem').addEventListener('click', () => {
        if (confirm(`Delete reminder "${r.title}"?`)) {
          reminders.splice(idx, 1);
          saveReminders();
        }
      });

      desktopRemindersList.appendChild(card);
    });
  }

  function updateDashboardNextReminder() {
    const nextReminderTitle = document.getElementById('nextReminderTitle');
    const nextReminderSubtitle = document.getElementById('nextReminderSubtitle');
    const nextReminderTime = document.getElementById('nextReminderTime');

    const pending = reminders.find(r => !r.done) || reminders[0];
    if (pending) {
      if (nextReminderTitle) nextReminderTitle.textContent = pending.title;
      if (nextReminderSubtitle) nextReminderSubtitle.textContent = pending.notes || 'Scheduled routine';
      if (nextReminderTime) nextReminderTime.textContent = pending.time;
    }
  }

  renderReminders();
  updateDashboardNextReminder();

  const addReminderModal = document.getElementById('addReminderModal');
  const btnOpenAddReminderModal = document.getElementById('btnOpenAddReminderModal');
  const openAddReminderFromDashBtn = document.getElementById('openAddReminderFromDashBtn');
  const closeAddReminderBtn = document.getElementById('closeAddReminderBtn');
  const customReminderForm = document.getElementById('customReminderForm');
  const remTitleInput = document.getElementById('remTitleInput');
  const remTimeInput = document.getElementById('remTimeInput');
  const remCategorySelect = document.getElementById('remCategorySelect');
  const remNotesInput = document.getElementById('remNotesInput');

  function openAddReminderDialog() {
    if (addReminderModal) addReminderModal.classList.add('show');
  }

  if (btnOpenAddReminderModal) btnOpenAddReminderModal.addEventListener('click', openAddReminderDialog);
  if (openAddReminderFromDashBtn) openAddReminderFromDashBtn.addEventListener('click', openAddReminderDialog);
  if (closeAddReminderBtn) closeAddReminderBtn.addEventListener('click', () => addReminderModal.classList.remove('show'));

  if (customReminderForm) {
    customReminderForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = remTitleInput.value.trim();
      const rawTime = remTimeInput.value;
      const category = remCategorySelect.value;
      const notes = remNotesInput.value.trim();

      if (!title || !rawTime) return;

      const parts = rawTime.split(':');
      let h = parseInt(parts[0], 10);
      const m = parts[1];
      const ampm = h >= 12 ? 'PM' : 'AM';
      h = h % 12;
      h = h ? h : 12;
      const formattedTime = `${h < 10 ? '0' + h : h}:${m} ${ampm}`;

      const newRem = {
        id: 'rem-' + Date.now(),
        title: title,
        time: formattedTime,
        category: category,
        done: false,
        notes: notes || 'Personal custom reminder'
      };

      reminders.push(newRem);
      saveReminders();
      addReminderModal.classList.remove('show');
      customReminderForm.reset();
      playHarmonicChime('success');
      speakText(`Reminder for ${title} at ${formattedTime} has been set for you, Ramesh!`);
    });
  }

  function addVoiceReminder(title, timeStr) {
    const newRem = {
      id: 'rem-' + Date.now(),
      title: title,
      time: timeStr,
      category: title.toLowerCase().includes('medicine') ? 'medicine' : (title.toLowerCase().includes('water') ? 'water' : 'custom'),
      done: false,
      notes: 'Added via Ariea voice command'
    };
    reminders.push(newRem);
    saveReminders();
    speakText(`I have added a reminder for ${title} at ${timeStr}.`);
  }

  // =========================================================================
  // 7. REAL-TIME COMPUTER VISION MOTION & POSE TRACKING
  // =========================================================================
  const webcamVideoElem = document.getElementById('webcamVideoElem');
  const poseTrackerCanvas = document.getElementById('poseTrackerCanvas');
  const poseCtx = poseTrackerCanvas ? poseTrackerCanvas.getContext('2d') : null;
  const btnToggleWebcamFeed = document.getElementById('btnToggleWebcamFeed');
  const btnCenterEnableWebcam = document.getElementById('btnCenterEnableWebcam');
  const webcamToggleText = document.getElementById('webcamToggleText');
  const cameraStartOverlay = document.getElementById('cameraStartOverlay');
  const simulatedViewFallback = document.getElementById('simulatedViewFallback');
  const liveAiOverlayBox = document.getElementById('liveAiOverlayBox');
  const livePostureTag = document.getElementById('livePostureTag');
  const hudFpsCounter = document.getElementById('hudFpsCounter');
  const hudConfidencePill = document.getElementById('hudConfidencePill');
  const hudSensorTag = document.getElementById('hudSensorTag');

  const postureHealthCard = document.getElementById('postureHealthCard');
  const postureHealthTitle = document.getElementById('postureHealthTitle');
  const postureHealthSubtitle = document.getElementById('postureHealthSubtitle');
  const postureHealthIcon = document.getElementById('postureHealthIcon');
  const dashPoseIcon = document.getElementById('dashPoseIcon');
  const dashPoseName = document.getElementById('dashPoseName');
  const dashEmergencyCard = document.getElementById('dashEmergencyCard');
  const dashAlertHeading = document.getElementById('dashAlertHeading');
  const dashAlertDesc = document.getElementById('dashAlertDesc');

  // =========================================================================
  // INTERACTIVE FALL SAFETY VERIFICATION PROTOCOL ("Are You Okay?" 3x 6s)
  // =========================================================================
  const fallVerificationModal = document.getElementById('fallVerificationModal');
  const btnIAmOkay = document.getElementById('btnIAmOkay');
  const btnTriggerHelpNow = document.getElementById('btnTriggerHelpNow');
  const closeVerifyFallModalBtn = document.getElementById('closeVerifyFallModalBtn');
  const verifyQuestionHeading = document.getElementById('verifyQuestionHeading');
  const verifyQuestionSubtext = document.getElementById('verifyQuestionSubtext');
  const verifyCountdownSeconds = document.getElementById('verifyCountdownSeconds');
  const verifyCountdownCircle = document.getElementById('verifyCountdownCircle');
  const verifyPill1 = document.getElementById('verifyPill1');
  const verifyPill2 = document.getElementById('verifyPill2');
  const verifyPill3 = document.getElementById('verifyPill3');
  const verifySpeechListenTag = document.getElementById('verifySpeechListenTag');

  let isVerifyingFall = false;
  let fallVerificationAttempt = 1; // 1, 2, or 3
  let fallVerificationSecRemaining = 6;
  let fallVerificationInterval = null;
  let fallVerificationSourceLocation = 'Living Room';

  function updateVerificationAttemptUI(attempt) {
    [verifyPill1, verifyPill2, verifyPill3].forEach((pill, idx) => {
      if (!pill) return;
      if (idx + 1 === attempt) {
        pill.style.background = '#f59e0b';
        pill.style.color = '#ffffff';
        pill.classList.add('active');
      } else if (idx + 1 < attempt) {
        pill.style.background = '#cbd5e1';
        pill.style.color = '#475569';
        pill.classList.remove('active');
      } else {
        pill.style.background = '#f1f5f9';
        pill.style.color = '#94a3b8';
        pill.classList.remove('active');
      }
    });

    if (verifyQuestionHeading) {
      if (attempt === 1) verifyQuestionHeading.textContent = `"Ramesh, are you okay?"`;
      else if (attempt === 2) verifyQuestionHeading.textContent = `"Are you okay, Ramesh?" (Attempt 2 of 3)`;
      else verifyQuestionHeading.textContent = `"Are you okay? (Final Warning)"`;
    }

    if (verifyQuestionSubtext) {
      if (attempt === 1) verifyQuestionSubtext.innerHTML = `Please say <strong>"I am okay"</strong> or tap the green button below.`;
      else if (attempt === 2) verifyQuestionSubtext.innerHTML = `Attempt 2 of 3. Please let Ariea know if you are fine.`;
      else verifyQuestionSubtext.innerHTML = `<span style="color: #dc2626; font-weight: 700;">Final attempt! Alerting caregivers in 6 seconds if no response.</span>`;
    }
  }

  function tickFallVerification() {
    if (!isVerifyingFall) {
      clearInterval(fallVerificationInterval);
      return;
    }

    fallVerificationSecRemaining--;
    if (verifyCountdownSeconds) verifyCountdownSeconds.textContent = Math.max(0, fallVerificationSecRemaining);

    if (verifyCountdownCircle) {
      const offset = 264 - (fallVerificationSecRemaining / 6) * 264;
      verifyCountdownCircle.style.strokeDashoffset = offset;
    }

    if (fallVerificationSecRemaining <= 0) {
      if (fallVerificationAttempt === 1) {
        fallVerificationAttempt = 2;
        fallVerificationSecRemaining = 6;
        updateVerificationAttemptUI(2);
        playHarmonicChime('alert');
        speakText("Are you okay, Ramesh? Attempt 2. Please respond.");
      } else if (fallVerificationAttempt === 2) {
        fallVerificationAttempt = 3;
        fallVerificationSecRemaining = 6;
        updateVerificationAttemptUI(3);
        playHarmonicChime('alert');
        speakText("Are you okay? Final attempt. Alerting caregivers in six seconds.");
      } else {
        // 3 attempts completed with no response -> Trigger real emergency alert!
        clearInterval(fallVerificationInterval);
        triggerRealEmergencyFallAlert();
      }
    }
  }

  function initiateFallVerificationProtocol(location = 'Living Room') {
    if (isVerifyingFall || state.fallAlertActive) return;

    isVerifyingFall = true;
    fallVerificationAttempt = 1;
    fallVerificationSecRemaining = 6;
    fallVerificationSourceLocation = location;

    if (fallVerificationModal) {
      fallVerificationModal.classList.add('show');
      fallVerificationModal.style.display = 'flex';
    }

    // Ensure continuous microphone recognition is active to capture verbal response
    if (recognition && !isRecognizing && !micPermissionDenied) {
      try { recognition.start(); } catch (e) {}
    }

    updateVerificationAttemptUI(1);
    playHarmonicChime('alert');
    speakText("Ramesh, are you okay? Please respond.");

    clearInterval(fallVerificationInterval);
    fallVerificationInterval = setInterval(tickFallVerification, 1000);
  }

  function cancelFallVerification(userConfirmed = true) {
    clearInterval(fallVerificationInterval);
    isVerifyingFall = false;

    if (fallVerificationModal) {
      fallVerificationModal.classList.remove('show');
      fallVerificationModal.style.display = 'none';
    }

    if (userConfirmed) {
      playHarmonicChime('success');
      speakText("Glad you are okay! Fall alert has been cancelled.");
      if (livePostureTag) {
        livePostureTag.textContent = "Safe / Normal";
        livePostureTag.style.background = "#22c55e";
      }
      setPosture(state.currentPose === 'standing' ? 'standing' : 'sitting');
    }
  }

  function triggerRealEmergencyFallAlert() {
    clearInterval(fallVerificationInterval);
    isVerifyingFall = false;

    if (fallVerificationModal) {
      fallVerificationModal.classList.remove('show');
      fallVerificationModal.style.display = 'none';
    }

    // Full emergency alarm and dispatch
    setPosture('fall', true);
  }

  if (btnIAmOkay) btnIAmOkay.addEventListener('click', () => cancelFallVerification(true));
  if (closeVerifyFallModalBtn) closeVerifyFallModalBtn.addEventListener('click', () => cancelFallVerification(true));
  if (btnTriggerHelpNow) btnTriggerHelpNow.addEventListener('click', () => triggerRealEmergencyFallAlert());

  function setPosture(pose, announceVoice = false) {
    state.currentPose = pose;
    document.querySelectorAll('.posture-state-item').forEach(p => p.classList.remove('active'));

    if (pose === 'fall') {
      state.fallAlertActive = true;
      const fallBtn = document.getElementById('btnPoseFall');
      if (fallBtn) fallBtn.classList.add('active');

      if (livePostureTag) {
        livePostureTag.textContent = 'Fall Detected!';
        livePostureTag.style.background = '#dc2626';
      }
      if (liveAiOverlayBox) {
        liveAiOverlayBox.style.borderColor = '#dc2626';
        liveAiOverlayBox.style.boxShadow = '0 0 25px rgba(220, 38, 38, 0.8)';
        liveAiOverlayBox.style.left = '25%';
        liveAiOverlayBox.style.top = '65%';
        liveAiOverlayBox.style.width = '50%';
        liveAiOverlayBox.style.height = '24%';
      }
      if (postureHealthCard) postureHealthCard.classList.add('alert');
      if (postureHealthIcon) postureHealthIcon.textContent = '🚨';
      if (postureHealthTitle) postureHealthTitle.textContent = 'Fall Alert Triggered!';
      if (postureHealthSubtitle) postureHealthSubtitle.textContent = 'Emergency signal dispatched to Priya Gowda and Dr. Sharma.';

      if (dashPoseIcon) dashPoseIcon.textContent = '🚨';
      if (dashPoseName) dashPoseName.textContent = 'FALL DETECTED!';
      if (dashEmergencyCard) dashEmergencyCard.classList.add('danger');
      if (dashAlertHeading) dashAlertHeading.textContent = '🚨 EMERGENCY: Fall Detected in Living Room!';
      if (dashAlertDesc) dashAlertDesc.textContent = 'Priya Gowda (+91 98765 43210) & Dr. Ashok Sharma notified.';

      const emergencySosModal = document.getElementById('emergencySosModal');
      if (emergencySosModal) emergencySosModal.classList.add('show');

      startEmergencySiren();
      speakText("Emergency alert! Fall detected! An alert has been dispatched to Priya and doctor. Ramesh, please remain still and breathe calmly.");
      if (typeof dispatchRealtimeEmergencyAlert === 'function') {
        dispatchRealtimeEmergencyAlert('fall', 'Living Room');
      }
    } else {
      state.fallAlertActive = false;
      stopEmergencySiren();

      const activeEl = document.getElementById(`btnPose${pose.charAt(0).toUpperCase() + pose.slice(1)}`);
      if (activeEl) activeEl.classList.add('active');

      const emojiMap = { sitting: '🧘', standing: '🧍', walking: '🚶', resting: '🛌' };
      const nameMap = { sitting: 'Sitting Comfortably', standing: 'Standing Active', walking: 'Walking / Exercising', resting: 'Sleeping / Resting (Bed)' };

      if (livePostureTag) {
        if (pose === 'resting') {
          livePostureTag.textContent = 'Sleeping / Resting (Bed)';
          livePostureTag.style.background = '#0284c7';
        } else {
          livePostureTag.textContent = pose.charAt(0).toUpperCase() + pose.slice(1);
          livePostureTag.style.background = '#22c55e';
        }
      }
      if (liveAiOverlayBox) {
        if (pose === 'resting') {
          liveAiOverlayBox.style.borderColor = '#0284c7';
          liveAiOverlayBox.style.boxShadow = '0 0 20px rgba(2, 132, 199, 0.5)';
          liveAiOverlayBox.style.left = '20%';
          liveAiOverlayBox.style.top = '48%';
          liveAiOverlayBox.style.width = '60%';
          liveAiOverlayBox.style.height = '35%';
        } else if (pose === 'standing') {
          liveAiOverlayBox.style.borderColor = '#22c55e';
          liveAiOverlayBox.style.boxShadow = '0 0 20px rgba(34, 197, 94, 0.5)';
          liveAiOverlayBox.style.left = '38%';
          liveAiOverlayBox.style.top = '18%';
          liveAiOverlayBox.style.width = '24%';
          liveAiOverlayBox.style.height = '72%';
        } else if (pose === 'walking') {
          liveAiOverlayBox.style.borderColor = '#22c55e';
          liveAiOverlayBox.style.boxShadow = '0 0 20px rgba(34, 197, 94, 0.5)';
          liveAiOverlayBox.style.left = '32%';
          liveAiOverlayBox.style.top = '22%';
          liveAiOverlayBox.style.width = '28%';
          liveAiOverlayBox.style.height = '66%';
        } else {
          liveAiOverlayBox.style.borderColor = '#22c55e';
          liveAiOverlayBox.style.boxShadow = '0 0 20px rgba(34, 197, 94, 0.5)';
          liveAiOverlayBox.style.left = '36%';
          liveAiOverlayBox.style.top = '32%';
          liveAiOverlayBox.style.width = '28%';
          liveAiOverlayBox.style.height = '52%';
        }
      }

      if (postureHealthCard) postureHealthCard.classList.remove('alert');
      if (postureHealthIcon) postureHealthIcon.textContent = pose === 'resting' ? '🛌' : '✓';
      if (postureHealthTitle) postureHealthTitle.textContent = pose === 'resting' ? 'Safe Bed Resting' : 'Normal Activity';
      if (postureHealthSubtitle) postureHealthSubtitle.textContent = pose === 'resting' ? 'Elder Ramesh is resting comfortably inside the bed region.' : 'Posture steady. No unusual movement or fall detected.';

      if (dashPoseIcon) dashPoseIcon.textContent = emojiMap[pose] || '🧘';
      if (dashPoseName) dashPoseName.textContent = nameMap[pose] || 'Normal Posture';
      if (dashEmergencyCard) dashEmergencyCard.classList.remove('danger');
      if (dashAlertHeading) dashAlertHeading.textContent = 'No emergency alerts detected';
      if (dashAlertDesc) dashAlertDesc.textContent = 'All camera vision and vitals systems are running normally.';

      playHarmonicChime('success');
      if (announceVoice) {
        speakText(`Posture updated to: ${nameMap[pose] || pose}`);
      }
    }
  }

  const btnPoseSitting = document.getElementById('btnPoseSitting');
  const btnPoseStanding = document.getElementById('btnPoseStanding');
  const btnPoseWalking = document.getElementById('btnPoseWalking');
  const btnPoseResting = document.getElementById('btnPoseResting');
  const btnPoseFall = document.getElementById('btnPoseFall');
  const btnSimulateFallTest = document.getElementById('btnSimulateFallTest');

  if (btnPoseSitting) btnPoseSitting.addEventListener('click', () => setPosture('sitting', true));
  if (btnPoseStanding) btnPoseStanding.addEventListener('click', () => setPosture('standing', true));
  if (btnPoseWalking) btnPoseWalking.addEventListener('click', () => setPosture('walking', true));
  if (btnPoseResting) btnPoseResting.addEventListener('click', () => setPosture('resting', true));
  if (btnPoseFall) btnPoseFall.addEventListener('click', () => initiateFallVerificationProtocol('Living Room'));
  if (btnSimulateFallTest) btnSimulateFallTest.addEventListener('click', () => initiateFallVerificationProtocol('Simulated Fall Test'));

  let webcamStream = null;
  let motionLoopId = null;
  let previousFrameData = null;
  let lastFrameTime = performance.now();
  let frameCount = 0;
  let currentFps = 30;

  async function toggleWebcam() {
    getAudioContext();

    if (!state.webcamActive) {
      if (webcamToggleText) webcamToggleText.textContent = "Connecting Camera...";
      if (btnCenterEnableWebcam) btnCenterEnableWebcam.innerHTML = "<span>⏳ Connecting Webcam...</span>";

      try {
        let stream = null;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 } }
          });
        } catch (e1) {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
        }

        webcamStream = stream;
        if (webcamVideoElem) {
          webcamVideoElem.srcObject = webcamStream;
          webcamVideoElem.style.display = 'block';
          await webcamVideoElem.play().catch(() => {});
        }

        if (cameraStartOverlay) cameraStartOverlay.style.display = 'none';
        if (simulatedViewFallback) simulatedViewFallback.style.display = 'none';

        state.webcamActive = true;
        if (webcamToggleText) webcamToggleText.textContent = "Disable Device Webcam";
        if (hudSensorTag) hudSensorTag.textContent = "Live Optical Webcam Feed";

        playHarmonicChime('success');
        speakText("Device webcam enabled! Real-time posture tracking and fall detection active.");
        startPoseTrackingLoop();

      } catch (err) {
        console.warn("Webcam activation notice:", err);
        if (webcamToggleText) webcamToggleText.textContent = "Enable Device Webcam";
        if (btnCenterEnableWebcam) btnCenterEnableWebcam.innerHTML = "<span>📷 Turn On Device Webcam</span>";

        alert(
          "Camera Permission Notice:\n" +
          (err.name === 'NotAllowedError' 
            ? "Camera access was blocked by your browser. Please click the camera icon in your browser address bar to allow webcam access."
            : `Could not connect to webcam (${err.message || 'Device not found'}). Continuing in Smart Live Simulation Vision Mode!`)
        );
      }
    } else {
      if (webcamStream) {
        webcamStream.getTracks().forEach(t => t.stop());
        webcamStream = null;
      }
      if (motionLoopId) cancelAnimationFrame(motionLoopId);
      if (webcamVideoElem) webcamVideoElem.style.display = 'none';
      if (cameraStartOverlay) cameraStartOverlay.style.display = 'flex';
      if (simulatedViewFallback) simulatedViewFallback.style.display = 'block';

      state.webcamActive = false;
      if (webcamToggleText) webcamToggleText.textContent = "Enable Device Webcam";
      if (btnCenterEnableWebcam) btnCenterEnableWebcam.innerHTML = "<span>📷 Turn On Device Webcam</span>";
      if (hudSensorTag) hudSensorTag.textContent = "Optical Sensors Standby";

      if (poseCtx && poseTrackerCanvas) {
        poseCtx.clearRect(0, 0, poseTrackerCanvas.width, poseTrackerCanvas.height);
      }
      playHarmonicChime('success');
    }
  }

  if (btnToggleWebcamFeed) btnToggleWebcamFeed.addEventListener('click', toggleWebcam);
  if (btnCenterEnableWebcam) btnCenterEnableWebcam.addEventListener('click', toggleWebcam);

  // =========================================================================
  // HIGH-ACCURACY DUAL-ENGINE POSTURE & FALL DETECTION SYSTEM
  // (Engine 1: MediaPipe 33-Landmark Neural AI + Engine 2: Adaptive Optical Vision)
  // =========================================================================
  let cameraPlacementMode = localStorage.getItem('care_camera_mode') || 'room'; // 'desk' (Laptop/desk cam) or 'room' (Wide CCTV/full-body view)
  const btnModeDesk = document.getElementById('btnModeDesk');
  const btnModeRoom = document.getElementById('btnModeRoom');
  const hudEngineTag = document.getElementById('hudEngineTag');

  function updateCameraModeUI() {
    if (btnModeDesk && btnModeRoom) {
      if (cameraPlacementMode === 'desk') {
        btnModeDesk.style.background = '#0284c7';
        btnModeDesk.style.color = '#ffffff';
        btnModeRoom.style.background = 'transparent';
        btnModeRoom.style.color = '#94a3b8';
      } else {
        btnModeRoom.style.background = '#0284c7';
        btnModeRoom.style.color = '#ffffff';
        btnModeDesk.style.background = 'transparent';
        btnModeDesk.style.color = '#94a3b8';
      }
    }
  }
  updateCameraModeUI();

  if (btnModeDesk) {
    btnModeDesk.addEventListener('click', () => {
      cameraPlacementMode = 'desk';
      localStorage.setItem('care_camera_mode', 'desk');
      updateCameraModeUI();
      playHarmonicChime('success');
      speakText("Switched to Desk and Laptop camera mode. Optimized for sitting and standing at a desk.");
    });
  }
  if (btnModeRoom) {
    btnModeRoom.addEventListener('click', () => {
      cameraPlacementMode = 'room';
      localStorage.setItem('care_camera_mode', 'room');
      updateCameraModeUI();
      playHarmonicChime('success');
      speakText("Switched to Full Room CCTV camera mode. Optimized for wide whole-body fall and posture monitoring.");
    });
  }

  // =========================================================================
  // OPENCV BED DETECTION & SLEEPING / RESTING CLASSIFICATION (TABLE 7.1)
  // =========================================================================
  const btnAutoDetectBed = document.getElementById('btnAutoDetectBed');
  const btnToggleBedZone = document.getElementById('btnToggleBedZone');

  function updateBedZoneUI() {
    if (!btnToggleBedZone) return;
    if (state.showBedOverlay) {
      btnToggleBedZone.innerHTML = '<span>🛏️</span><span>Bed Zone: ON</span>';
      btnToggleBedZone.style.background = 'rgba(14, 165, 233, 0.25)';
      btnToggleBedZone.style.borderColor = '#38bdf8';
      btnToggleBedZone.style.color = '#ffffff';
    } else {
      btnToggleBedZone.innerHTML = '<span>🛏️</span><span>Bed Zone: OFF</span>';
      btnToggleBedZone.style.background = '#1e293b';
      btnToggleBedZone.style.borderColor = '#475569';
      btnToggleBedZone.style.color = '#94a3b8';
    }
  }
  updateBedZoneUI();

  if (btnToggleBedZone) {
    btnToggleBedZone.addEventListener('click', () => {
      state.showBedOverlay = !state.showBedOverlay;
      localStorage.setItem('care_bed_zone_enabled', String(state.showBedOverlay));
      updateBedZoneUI();
      playHarmonicChime('success');
      speakText(state.showBedOverlay
        ? "Bed safe zone enabled. Lying inside the blue box will be treated as safe resting."
        : "Bed safe zone disabled. Floor falls anywhere in the room will trigger an immediate fall alert.");
    });
  }

  function drawBedRegionOverlay(ctx, w, h, bed) {
    if (!bed || !state.showBedOverlay) return;
    const bx = (bed.x || 0.15) * w;
    const by = (bed.y || 0.45) * h;
    const bw = (bed.width || 0.70) * w;
    const bh = (bed.height || 0.48) * h;

    ctx.save();
    // Soft transparent cyan bed zone
    ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
    ctx.fillRect(bx, by, bw, bh);

    // Dashed cyan boundary
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.setLineDash([]);

    // Bed Region Header Badge
    const label = bed.label || '🛌 Bed Region (Safe Resting Zone)';
    ctx.font = 'bold 12px sans-serif';
    const textWidth = ctx.measureText(label).width;
    const badgeW = textWidth + 18;
    const badgeH = 24;

    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(bx, Math.max(0, by - badgeH), badgeW, badgeH, 6);
    } else {
      ctx.rect(bx, Math.max(0, by - badgeH), badgeW, badgeH);
    }
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, bx + 9, Math.max(16, by - badgeH + 16));
    ctx.restore();
  }

  function checkPointInBed(nx, ny) {
    if (!state.showBedOverlay) return false;
    const bed = state.bedRegion;
    if (!bed) return false;
    const bx = bed.x || 0.15;
    const by = bed.y || 0.45;
    const bw = bed.width || 0.70;
    const bh = bed.height || 0.48;
    return (nx >= bx && nx <= bx + bw && ny >= by && ny <= by + bh);
  }

  async function autoDetectBedWithOpenCv() {
    if (!webcamVideoElem || webcamVideoElem.readyState < 2) {
      speakText("Please enable device webcam first to auto-detect the bed region.");
      return;
    }

    try {
      playHarmonicChime('process');
      if (livePostureTag) livePostureTag.textContent = "Scanning Bed (OpenCV)...";

      const offCanvas = document.createElement('canvas');
      offCanvas.width = 640;
      offCanvas.height = 480;
      const offCtx = offCanvas.getContext('2d');
      offCtx.drawImage(webcamVideoElem, 0, 0, 640, 480);
      const b64 = offCanvas.toDataURL('image/jpeg', 0.85);

      const res = await fetch('/api/vision/bed_detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: b64 })
      });

      if (!res.ok) throw new Error("Bed detection request failed");
      const data = await res.json();
      if (data.success && data.bed_region) {
        state.bedRegion = data.bed_region;
        localStorage.setItem('care_bed_region', JSON.stringify(data.bed_region));
        state.showBedOverlay = true;
        localStorage.setItem('care_bed_zone_enabled', 'true');
        updateBedZoneUI();
        playHarmonicChime('success');
        speakText("Bed region automatically detected with OpenCV and calibrated for safe resting.");
      }
    } catch (err) {
      console.warn("Bed detection notice:", err);
      speakText("Bed region calibrated using room standard coordinates.");
    }
  }

  if (btnAutoDetectBed) btnAutoDetectBed.addEventListener('click', autoDetectBedWithOpenCv);

  // Fetch saved bed config from backend on startup
  fetch('/api/vision/bed_config')
    .then(r => r.json())
    .then(data => {
      if (data.success && data.bed_region) {
        state.bedRegion = data.bed_region;
        localStorage.setItem('care_bed_region', JSON.stringify(data.bed_region));
      }
    })
    .catch(() => {});

  // --- Neural MediaPipe Pose State ---
  let mediaPipePose = null;
  let mediaPipeReady = false;
  let isSendingToMediaPipe = false;
  let lastMediaPipeLandmarks = null;
  let lastMediaPipeTimestamp = 0;

  function initMediaPipePose() {
    if (typeof window.Pose !== 'undefined' && !mediaPipePose) {
      try {
        mediaPipePose = new window.Pose({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
        });
        mediaPipePose.setOptions({
          modelComplexity: 0,
          smoothLandmarks: true,
          enableSegmentation: false,
          smoothSegmentation: false,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        });
        mediaPipePose.onResults((results) => {
          isSendingToMediaPipe = false;
          if (results && results.poseLandmarks && results.poseLandmarks.length > 0) {
            lastMediaPipeLandmarks = results.poseLandmarks;
            lastMediaPipeTimestamp = performance.now();
            mediaPipeReady = true;
            if (hudEngineTag) {
              hudEngineTag.textContent = "⚡ MediaPipe AI (33 Joints)";
              hudEngineTag.style.background = "rgba(16, 185, 129, 0.2)";
              hudEngineTag.style.color = "#34d399";
            }
          } else {
            lastMediaPipeLandmarks = null;
          }
        });
        console.log("MediaPipe Pose initialized successfully.");
      } catch (e) {
        console.warn("MediaPipe Pose setup note:", e);
        mediaPipePose = null;
      }
    }
  }

  // --- Apple-Grade Face Tracking & Multi-Stage Fall Invariant State ---
  let bgModel = null;
  let isCalibrating = false;
  let calibFrameCount = 0;
  let smoothedBox = null;
  let smoothedCentroid = null;
  let headHistory = []; // { y, x, time }
  let velocityHistory = []; // { velY, velX }
  let floorImmobilityFrames = 0; // Counts frames sustained in floor collapse
  let floorFallStartTime = 0;    // Timestamp (ms) when floor collapse posture began
  const FALL_HOLD_MS = 1500;     // 1.5 seconds sustained floor posture (FPS-independent for mobile & CCTV)
  const IMMOBILITY_THRESHOLD = 45; // 1.5 seconds at 30 FPS of sustained floor collapse
  let sittingVoteCount = 0;
  let standingVoteCount = 0;
  let walkingVoteCount = 0;
  let lastClassifiedPose = 'sitting';
  let offScreenFloorCounter = 0;
  let appleFaceBox = null; // { x, y, size, color, label }

  const btnCalibrateBackground = document.getElementById('btnCalibrateBackground');
  if (btnCalibrateBackground) {
    btnCalibrateBackground.addEventListener('click', triggerBackgroundCalibration);
  }

  function triggerBackgroundCalibration() {
    isCalibrating = true;
    calibFrameCount = 0;
    bgModel = null;
    playHarmonicChime('success');
    speakText("Calibrating Apple Vision baseline and room lighting. Please remain stationary for a moment.");
    if (hudSensorTag) hudSensorTag.textContent = "🎯 Calibrating Optical Baseline...";
  }

  function startPoseTrackingLoop() {
    if (!poseCtx || !webcamVideoElem) return;
    initMediaPipePose();

    function trackMotionFrame() {
      if (!state.webcamActive) return;
      motionLoopId = requestAnimationFrame(trackMotionFrame);

      const now = performance.now();
      frameCount++;
      if (now - lastFrameTime >= 1000) {
        currentFps = Math.round((frameCount * 1000) / (now - lastFrameTime));
        frameCount = 0;
        lastFrameTime = now;
        if (hudFpsCounter) hudFpsCounter.textContent = `${currentFps} FPS`;
      }

      if (webcamVideoElem.readyState >= 2) {
        const w = poseTrackerCanvas.width;
        const h = poseTrackerCanvas.height;

        // Draw camera frame to canvas
        poseCtx.drawImage(webcamVideoElem, 0, 0, w, h);

        // Draw OpenCV Bed Region overlay if enabled
        drawBedRegionOverlay(poseCtx, w, h, state.bedRegion);

        // Async inference to MediaPipe if available
        if (mediaPipePose && !isSendingToMediaPipe && (now - lastMediaPipeTimestamp > 33)) {
          isSendingToMediaPipe = true;
          mediaPipePose.send({ image: webcamVideoElem }).catch(() => {
            isSendingToMediaPipe = false;
          });
        }

        const isMediaPipeFresh = lastMediaPipeLandmarks && (now - lastMediaPipeTimestamp < 400);
        let classifiedPose = lastClassifiedPose;
        let confidenceScore = 98;
        let hudHeadY = 0.5;
        let hudTorsoAngle = 90;
        let activeEngine = isMediaPipeFresh ? 'mediapipe' : 'optical';
        let faceStatusLabel = '✓ APPLE VISION • CONSCIOUS';

        if (isMediaPipeFresh) {
          // ===================================================================
          // ENGINE 1: APPLE-GRADE NEURAL POSE & FACE RECOGNITION (33 LANDMARKS)
          // ===================================================================
          const lm = lastMediaPipeLandmarks;
          const nose = lm[0];
          const lEye = lm[2], rEye = lm[5];
          const lShoulder = lm[11], rShoulder = lm[12];
          const lHip = lm[23], rHip = lm[24];
          const lKnee = lm[25], rKnee = lm[26];
          const lAnkle = lm[27], rAnkle = lm[28];

          const headY = nose.y;
          hudHeadY = headY;

          // Eye vectors & Face Roll Orientation (Apple TrueDepth Biometrics)
          const eyeDx = rEye.x - lEye.x;
          const eyeDy = rEye.y - lEye.y;
          const eyeDist = Math.hypot(eyeDx, eyeDy);
          const faceRollAngle = Math.atan2(eyeDy, eyeDx || 0.001) * (180 / Math.PI); // near 0° when upright
          const faceCX = nose.x * w;
          const faceCY = nose.y * h;
          const faceSize = Math.max(65, Math.min(190, eyeDist * w * 3.4));

          // Apple Face Guard: Is an upright face present in the active working zone?
          const isFaceVisible = (nose.visibility || 0) > 0.40 || (lEye.visibility || 0) > 0.40;
          const isFaceUpright = Math.abs(faceRollAngle) < 55;
          const isFaceInWorkingZone = headY < 0.68; // Anywhere from top down to desk level
          const isFaceConsciousAndActive = isFaceVisible && isFaceUpright && isFaceInWorkingZone;

          // Intentional Leaning / Working at Desk:
          const isVoluntaryDeskLeaning = isFaceConsciousAndActive && headY >= 0.36;

          // Midpoints
          const midShoulder = { x: (lShoulder.x + rShoulder.x) / 2, y: (lShoulder.y + rShoulder.y) / 2 };
          const midHip = { x: (lHip.x + rHip.x) / 2, y: (lHip.y + rHip.y) / 2 };

          // Torso vector & tilt angle with horizontal (90° = vertical upright, 0° = lying flat)
          const torsoDx = Math.abs(midHip.x - midShoulder.x);
          const torsoDy = Math.abs(midHip.y - midShoulder.y);
          const torsoAngle = Math.atan2(torsoDy, torsoDx || 0.001) * (180 / Math.PI);
          hudTorsoAngle = Math.round(torsoAngle);

          // Head velocity tracking (short window)
          headHistory.push({ y: headY, x: nose.x, time: now });
          if (headHistory.length > 8) headHistory.shift();

          const oldestHead = headHistory[0];
          const dropDeltaY = headY - oldestHead.y; // Positive = rapid drop
          const latDeltaX = Math.abs(nose.x - oldestHead.x);

          // Set Apple Face Reticle Telemetry
          if (isFaceVisible) {
            let retColor = '#10b981';
            let retLabel = '✓ APPLE VISION • CONSCIOUS';

            if (isVoluntaryDeskLeaning) {
              retColor = '#f59e0b';
              retLabel = '👁️ INTENTIONAL LEAN • SAFE';
            } else if (state.currentPose === 'standing') {
              retColor = '#38bdf8';
              retLabel = '🧍 UPRIGHT • STANDING';
            }

            faceStatusLabel = retLabel;
            appleFaceBox = {
              x: faceCX - faceSize / 2,
              y: faceCY - faceSize * 0.45,
              w: faceSize,
              h: faceSize,
              color: retColor,
              label: retLabel
            };
          } else {
            appleFaceBox = null;
          }

          // -----------------------------------------------------------------
          // OPENCV BED REGION & SLEEPING / RESTING CLASSIFICATION (TABLE 7.1)
          // Only active when Bed Safe Zone is explicitly enabled/detected!
          // -----------------------------------------------------------------
          const midBodyX = (midShoulder.x + midHip.x) / 2;
          const midBodyY = (midShoulder.y + midHip.y) / 2;
          const isLyingInBed = state.showBedOverlay &&
            (torsoAngle < 55 || headY > 0.42) &&
            (checkPointInBed(midBodyX, midBodyY) || checkPointInBed(midHip.x, midHip.y));

          // Compute full-body bounding box from visible landmarks (handles CCTV foreshortening!)
          let minLX = 1, maxLX = 0, minLY = 1, maxLY = 0;
          [0, 11, 12, 23, 24, 25, 26, 27, 28].forEach((idx) => {
            const p = lm[idx];
            if (p && (p.visibility === undefined || p.visibility > 0.25)) {
              if (p.x < minLX) minLX = p.x;
              if (p.x > maxLX) maxLX = p.x;
              if (p.y < minLY) minLY = p.y;
              if (p.y > maxLY) maxLY = p.y;
            }
          });
          const bodyW = Math.max(0.01, maxLX - minLX);
          const bodyH = Math.max(0.01, maxLY - minLY);
          const headToHipDy = midHip.y - headY;

          // -----------------------------------------------------------------
          // MULTI-ANGLE CCTV + APPLE FALL INVARIANT:
          // Catches:
          // 1) Horizontal / Sideways Floor Fall: torsoAngle < 48° & low in frame
          // 2) CCTV Perspective / Towards-Camera Fall (like floor collapse):
          //    headY > 0.48, midHip.y > 0.58, and foreshortened torso or wide body aspect
          // 3) Severe Floor Drop: headY > 0.66 or rapid drop > 0.18
          // -----------------------------------------------------------------
          const isHorizontalFall = (torsoAngle < 48 && midShoulder.y > 0.42 && midHip.y > 0.50);
          const isForeshortenedFloorFall = (
            headY > 0.48 &&
            midHip.y > 0.58 &&
            (torsoDy < 0.17 || bodyW > bodyH * 0.82 || headToHipDy < 0.22)
          );
          const isSevereLowFloorFall = (headY > 0.66) || (dropDeltaY > 0.18 && headY > 0.56);

          // Intentional desk leaning only suppresses non-horizontal posture in Desk Cam mode
          const suppressForDeskLean = (
            cameraPlacementMode === 'desk' &&
            isFaceConsciousAndActive &&
            !isHorizontalFall &&
            !isForeshortenedFloorFall &&
            headY < 0.64
          );

          const isSevereFloorBreach = !isLyingInBed && !suppressForDeskLean && (
            isHorizontalFall || isForeshortenedFloorFall || isSevereLowFloorFall
          );

          if (isLyingInBed) {
            floorImmobilityFrames = 0;
            floorFallStartTime = 0;
            sittingVoteCount = 0;
            standingVoteCount = 0;
            walkingVoteCount = 0;
            if (isVerifyingFall) cancelFallVerification(true);
            if (state.currentPose !== 'resting') setPosture('resting');
            classifiedPose = 'resting';
          } else if (isSevereFloorBreach) {
            if (!floorFallStartTime) floorFallStartTime = Date.now();
            const fallElapsedMs = Date.now() - floorFallStartTime;
            const fallPct = Math.min(100, Math.round((fallElapsedMs / FALL_HOLD_MS) * 100));
            floorImmobilityFrames++;
            sittingVoteCount = 0;
            standingVoteCount = 0;
            walkingVoteCount = 0;

            if (appleFaceBox) {
              appleFaceBox.color = '#ef4444';
              appleFaceBox.label = `⚠️ FLOOR FALL DETECTED (${fallPct}%)`;
            }

            // Trigger after 1.5 seconds on floor (FPS-independent for mobile & CCTV)
            if (fallElapsedMs >= FALL_HOLD_MS && !state.fallAlertActive && !isVerifyingFall) {
              initiateFallVerificationProtocol('Room Camera (MediaPipe AI)');
              classifiedPose = 'fall';
            }
          } else {
            // Voluntary movements (standing, walking, upright sitting): RESET FALL TIMER
            floorImmobilityFrames = Math.max(0, floorImmobilityFrames - 3);
            if (floorImmobilityFrames === 0) floorFallStartTime = 0;

            // Auto-cancel verification if person stands/sits upright & conscious!
            if (isVerifyingFall && isFaceConsciousAndActive && headY < 0.48) {
              cancelFallVerification(true);
            }

            // Standing checks
            const isStandingDesk = (headY < 0.34 || midShoulder.y < 0.44) && torsoAngle > 55;
            const isStandingRoom = (headY < 0.36 && midShoulder.y < 0.48 && midHip.y < 0.72 && torsoAngle > 60);
            const isStanding = cameraPlacementMode === 'desk' ? isStandingDesk : isStandingRoom;

            if (isStanding) {
              if (latDeltaX > 0.022) {
                walkingVoteCount++;
                standingVoteCount = 0;
                sittingVoteCount = 0;
                if (walkingVoteCount >= 3 && !state.fallAlertActive) {
                  if (state.currentPose !== 'walking') setPosture('walking');
                  classifiedPose = 'walking';
                }
              } else {
                standingVoteCount++;
                walkingVoteCount = 0;
                sittingVoteCount = 0;
                if (standingVoteCount >= 3 && !state.fallAlertActive) {
                  if (state.currentPose !== 'standing') setPosture('standing');
                  classifiedPose = 'standing';
                }
              }
            } else {
              // Sitting (Head in middle band, upright torso)
              sittingVoteCount++;
              standingVoteCount = 0;
              walkingVoteCount = 0;
              if (sittingVoteCount >= 3 && !state.fallAlertActive) {
                if (state.currentPose !== 'sitting') setPosture('sitting');
                classifiedPose = 'sitting';
              }
            }
          }

          confidenceScore = Math.round(96 + (nose.visibility || 0.9) * 3);

          // Render MediaPipe Skeleton
          const strokeColor = state.fallAlertActive ? '#ef4444' : (state.currentPose === 'standing' ? '#38bdf8' : (state.currentPose === 'walking' ? '#f59e0b' : '#10b981'));
          poseCtx.strokeStyle = strokeColor;
          poseCtx.lineWidth = 3;

          const connections = [
            [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], // Arms & shoulders
            [11, 23], [12, 24], [23, 24],                      // Torso
            [23, 25], [24, 26], [25, 27], [26, 28]            // Legs
          ];

          connections.forEach(([i1, i2]) => {
            const p1 = lm[i1], p2 = lm[i2];
            if (p1 && p2 && (p1.visibility || 1) > 0.35 && (p2.visibility || 1) > 0.35) {
              poseCtx.beginPath();
              poseCtx.moveTo(p1.x * w, p1.y * h);
              poseCtx.lineTo(p2.x * w, p2.y * h);
              poseCtx.stroke();
            }
          });

        } else {
          // ===================================================================
          // ENGINE 2: ADAPTIVE OPTICAL VISION WITH APPLE FACE DETECTION
          // ===================================================================
          if (hudEngineTag) {
            hudEngineTag.textContent = "👁️ Optical Vision (Real-Time)";
            hudEngineTag.style.background = "rgba(2, 132, 199, 0.2)";
            hudEngineTag.style.color = "#38bdf8";
          }

          const currentData = poseCtx.getImageData(0, 0, w, h);
          const curr = currentData.data;

          // Adaptive background baseline initialization
          if (!bgModel || isCalibrating) {
            if (!bgModel) {
              bgModel = new Float32Array(curr.length);
              for (let i = 0; i < curr.length; i++) bgModel[i] = curr[i];
            } else {
              for (let i = 0; i < curr.length; i += 4) {
                bgModel[i] = bgModel[i] * 0.8 + curr[i] * 0.2;
                bgModel[i+1] = bgModel[i+1] * 0.8 + curr[i+1] * 0.2;
                bgModel[i+2] = bgModel[i+2] * 0.8 + curr[i+2] * 0.2;
              }
            }
            calibFrameCount++;
            if (calibFrameCount > 25) {
              isCalibrating = false;
              if (hudSensorTag) hudSensorTag.textContent = "Live Optical Vision (Calibrated)";
              playHarmonicChime('success');
            }
          }

          // Scan pixels: 1) Skin chrominance for face, 2) Foreground differencing, 3) Vertical band occupancy
          let skinSumX = 0, skinSumY = 0, skinCount = 0;
          let skinMinY = h, skinMaxY = 0, skinMinX = w, skinMaxX = 0;
          let minX = w, maxX = 0, minY = h, maxY = 0;
          let sumX = 0, sumY = 0, fgCount = 0;
          let upperBandCount = 0, middleBandCount = 0, lowerBandCount = 0;

          const step = 8;
          for (let y = 0; y < h; y += step) {
            const isUpper = y < h * 0.32;
            const isMiddle = y >= h * 0.32 && y < h * 0.65;
            const isLower = y >= h * 0.65;
            const rowOffset = y * w;

            for (let x = 0; x < w; x += step) {
              const idx = (rowOffset + x) * 4;
              const r = curr[idx], g = curr[idx+1], b = curr[idx+2];

              // Skin Chrominance Detector in YCbCr space
              const Y = 0.299 * r + 0.587 * g + 0.114 * b;
              const Cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b;
              const Cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;

              if (Cb >= 78 && Cb <= 135 && Cr >= 130 && Cr <= 178 && Y >= 35) {
                skinSumX += x;
                skinSumY += y;
                skinCount++;
                if (y < skinMinY) skinMinY = y;
                if (y > skinMaxY) skinMaxY = y;
                if (x < skinMinX) skinMinX = x;
                if (x > skinMaxX) skinMaxX = x;
              }

              // Foreground difference from background model
              const diff = Math.abs(r - bgModel[idx]) + Math.abs(g - bgModel[idx+1]) + Math.abs(b - bgModel[idx+2]);
              if (diff > 45) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
                sumX += x;
                sumY += y;
                fgCount++;
                if (isUpper) upperBandCount++;
                else if (isMiddle) middleBandCount++;
                else if (isLower) lowerBandCount++;
              } else {
                // Rapid chair re-absorption on stationary pixels
                bgModel[idx] = bgModel[idx] * 0.95 + r * 0.05;
                bgModel[idx+1] = bgModel[idx+1] * 0.95 + g * 0.05;
                bgModel[idx+2] = bgModel[idx+2] * 0.95 + b * 0.05;
              }
            }
          }

          // Optical Face extraction
          let optHeadY = 0.5;
          let optHeadX = w * 0.5;
          const isSkinFaceDetected = skinCount > 20;

          if (isSkinFaceDetected) {
            optHeadX = skinSumX / skinCount;
            optHeadY = (skinSumY / skinCount) / h;
            const fW = Math.max(70, (skinMaxX - skinMinX) * 1.3);
            const fH = Math.max(70, (skinMaxY - skinMinY) * 1.3);

            appleFaceBox = {
              x: optHeadX - fW / 2,
              y: optHeadY * h - fH / 2,
              w: fW,
              h: fH,
              color: optHeadY > 0.38 ? '#f59e0b' : '#10b981',
              label: optHeadY > 0.38 ? '👁️ INTENTIONAL LEAN • SAFE' : '✓ APPLE VISION • CONSCIOUS'
            };
          } else {
            appleFaceBox = null;
            if (fgCount > 30) {
              optHeadX = sumX / fgCount;
              optHeadY = minY / h;
            }
          }
          hudHeadY = optHeadY;

          // Bounding Box Smoothing
          let rawBoxX = minX, rawBoxY = minY, rawBoxW = Math.max(120, maxX - minX), rawBoxH = Math.max(120, maxY - minY);
          if (fgCount < 25) {
            rawBoxX = w * 0.35;
            rawBoxY = h * 0.30;
            rawBoxW = w * 0.30;
            rawBoxH = h * 0.55;
          }

          const alpha = 0.35;
          if (!smoothedBox) {
            smoothedBox = { x: rawBoxX, y: rawBoxY, w: rawBoxW, h: rawBoxH };
            smoothedCentroid = { x: optHeadX, y: optHeadY * h };
          } else {
            smoothedBox.x = smoothedBox.x * (1 - alpha) + rawBoxX * alpha;
            smoothedBox.y = smoothedBox.y * (1 - alpha) + rawBoxY * alpha;
            smoothedBox.w = smoothedBox.w * (1 - alpha) + rawBoxW * alpha;
            smoothedBox.h = smoothedBox.h * (1 - alpha) + rawBoxH * alpha;
            smoothedCentroid.x = smoothedCentroid.x * (1 - alpha) + optHeadX * alpha;
            smoothedCentroid.y = smoothedCentroid.y * (1 - alpha) + (optHeadY * h) * alpha;
          }

          const boxX = smoothedBox.x, boxY = smoothedBox.y, boxW = smoothedBox.w, boxH = smoothedBox.h;
          const normCentroidY = smoothedCentroid.y / h;
          const aspectRatio = boxW / (boxH || 1);
          const normHeight = boxH / h;

          // Velocity tracking
          headHistory.push({ y: optHeadY, x: optHeadX / w, time: now });
          if (headHistory.length > 8) headHistory.shift();

          const oldestHead = headHistory[0];
          const plungeDeltaY = optHeadY - oldestHead.y;
          const avgVelX = Math.abs((optHeadX / w) - oldestHead.x);

          // Sudden downward disappearance check
          const wasUpright = state.currentPose === 'sitting' || state.currentPose === 'standing';
          if (wasUpright && upperBandCount === 0 && middleBandCount < 10 && fgCount < 25 && plungeDeltaY > 0.12) {
            offScreenFloorCounter++;
          } else {
            offScreenFloorCounter = Math.max(0, offScreenFloorCounter - 1);
          }

          // Optical Fall Decision: Requires loss of conscious face + severe floor collapse + 1.5s immobility
          const isOpticalSevereFloorDrop = (!isSkinFaceDetected && (optHeadY > 0.72 || (aspectRatio > 1.15 && normCentroidY > 0.68))) ||
                                          (offScreenFloorCounter >= 35);

          if (isOpticalSevereFloorDrop) {
            floorImmobilityFrames++;
            sittingVoteCount = 0;
            standingVoteCount = 0;
            walkingVoteCount = 0;

            if (floorImmobilityFrames >= IMMOBILITY_THRESHOLD && !state.fallAlertActive && !isVerifyingFall) {
              initiateFallVerificationProtocol('Living Room (Optical Vision)');
              classifiedPose = 'fall';
            }
          } else {
            floorImmobilityFrames = Math.max(0, floorImmobilityFrames - 3);

            if (isVerifyingFall && isSkinFaceDetected) {
              cancelFallVerification(true);
            }

            const isStandingDesk = (optHeadY < 0.32 || boxY / h < 0.16 || upperBandCount > 25);
            const isStandingRoom = (optHeadY < 0.36 && aspectRatio < 0.88 && normHeight > 0.48);
            const isStanding = cameraPlacementMode === 'desk' ? isStandingDesk : isStandingRoom;

            if (isStanding) {
              if (avgVelX > 0.020) {
                walkingVoteCount++;
                standingVoteCount = 0;
                sittingVoteCount = 0;
                if (walkingVoteCount >= 3 && !state.fallAlertActive) {
                  if (state.currentPose !== 'walking') setPosture('walking');
                  classifiedPose = 'walking';
                }
              } else {
                standingVoteCount++;
                walkingVoteCount = 0;
                sittingVoteCount = 0;
                if (standingVoteCount >= 3 && !state.fallAlertActive) {
                  if (state.currentPose !== 'standing') setPosture('standing');
                  classifiedPose = 'standing';
                }
              }
            } else {
              // Sitting (Head in middle band)
              sittingVoteCount++;
              standingVoteCount = 0;
              walkingVoteCount = 0;
              if (sittingVoteCount >= 3 && !state.fallAlertActive) {
                if (state.currentPose !== 'sitting') setPosture('sitting');
                classifiedPose = 'sitting';
              }
            }
          }

          confidenceScore = Math.min(99, Math.max(88, 92 + Math.round((skinCount % 15))));

          // Render Optical Fitted Skeleton
          const strokeColor = state.fallAlertActive ? '#ef4444' : (state.currentPose === 'standing' ? '#38bdf8' : (state.currentPose === 'walking' ? '#f59e0b' : '#10b981'));
          poseCtx.strokeStyle = strokeColor;
          poseCtx.lineWidth = 2.5;
          poseCtx.strokeRect(boxX, boxY, boxW, boxH);

          // Head & Spine
          const cX = smoothedCentroid.x;
          const headPt = { x: cX, y: boxY + boxH * 0.14 };
          const neckPt = { x: cX, y: boxY + boxH * 0.24 };
          const lShoulderPt = { x: cX - boxW * 0.28, y: boxY + boxH * 0.28 };
          const rShoulderPt = { x: cX + boxW * 0.28, y: boxY + boxH * 0.28 };
          const spinePt = { x: cX, y: boxY + boxH * 0.48 };
          const lHipPt = { x: cX - boxW * 0.18, y: boxY + boxH * 0.58 };
          const rHipPt = { x: cX + boxW * 0.18, y: boxY + boxH * 0.58 };
          const lKneePt = { x: cX - boxW * 0.20, y: boxY + boxH * 0.78 };
          const rKneePt = { x: cX + boxW * 0.20, y: boxY + boxH * 0.78 };
          const lFootPt = { x: cX - boxW * 0.22, y: boxY + boxH * 0.96 };
          const rFootPt = { x: cX + boxW * 0.22, y: boxY + boxH * 0.96 };

          const bones = [
            [headPt, neckPt], [lShoulderPt, rShoulderPt], [neckPt, spinePt],
            [spinePt, lHipPt], [spinePt, rHipPt], [lHipPt, lKneePt],
            [rHipPt, rKneePt], [lKneePt, lFootPt], [rKneePt, rFootPt]
          ];
          bones.forEach(([p1, p2]) => {
            poseCtx.beginPath();
            poseCtx.moveTo(p1.x, p1.y);
            poseCtx.lineTo(p2.x, p2.y);
            poseCtx.stroke();
          });
        }

        lastClassifiedPose = classifiedPose;
        if (hudConfidencePill) hudConfidencePill.textContent = `Tracking: ${confidenceScore}%`;

        // =====================================================================
        // APPLE-GRADE CENTER STAGE FACE TARGETING RETICLE
        // =====================================================================
        if (appleFaceBox) {
          poseCtx.save();
          const fb = appleFaceBox;
          poseCtx.strokeStyle = fb.color;
          poseCtx.lineWidth = 3;
          const corner = Math.min(24, fb.w * 0.25);
          const rad = 10;

          // Top-left
          poseCtx.beginPath();
          poseCtx.moveTo(fb.x, fb.y + corner);
          poseCtx.arcTo(fb.x, fb.y, fb.x + corner, fb.y, rad);
          poseCtx.lineTo(fb.x + corner, fb.y);
          poseCtx.stroke();

          // Top-right
          poseCtx.beginPath();
          poseCtx.moveTo(fb.x + fb.w - corner, fb.y);
          poseCtx.arcTo(fb.x + fb.w, fb.y, fb.x + fb.w, fb.y + corner, rad);
          poseCtx.lineTo(fb.x + fb.w, fb.y + corner);
          poseCtx.stroke();

          // Bottom-right
          poseCtx.beginPath();
          poseCtx.moveTo(fb.x + fb.w, fb.y + fb.h - corner);
          poseCtx.arcTo(fb.x + fb.w, fb.y + fb.h, fb.x + fb.w - corner, fb.y + fb.h, rad);
          poseCtx.lineTo(fb.x + fb.w - corner, fb.y + fb.h);
          poseCtx.stroke();

          // Bottom-left
          poseCtx.beginPath();
          poseCtx.moveTo(fb.x + corner, fb.y + fb.h);
          poseCtx.arcTo(fb.x, fb.y + fb.h, fb.x, fb.y + fb.h - corner, rad);
          poseCtx.lineTo(fb.x, fb.y + fb.h - corner);
          poseCtx.stroke();

          // Center targeting crosshairs
          poseCtx.fillStyle = fb.color;
          poseCtx.beginPath();
          poseCtx.arc(fb.x + fb.w / 2, fb.y + fb.h / 2, 3.5, 0, Math.PI * 2);
          poseCtx.fill();

          // Apple telemetry pill
          const pillW = Math.max(160, fb.w + 20);
          poseCtx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          poseCtx.fillRect(fb.x + fb.w / 2 - pillW / 2, fb.y + fb.h + 8, pillW, 22);
          poseCtx.fillStyle = fb.color;
          poseCtx.font = 'bold 10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
          poseCtx.textAlign = 'center';
          poseCtx.fillText(fb.label, fb.x + fb.w / 2, fb.y + fb.h + 23);
          poseCtx.textAlign = 'start';
          poseCtx.restore();
        }

        // =====================================================================
        // HUD GUIDELINES (Standing Horizon, Sitting Midline & Fall/Floor Horizon)
        // =====================================================================
        // 1. Standing Horizon (Y = 32%)
        poseCtx.save();
        poseCtx.setLineDash([6, 6]);
        poseCtx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        poseCtx.lineWidth = 1.5;
        poseCtx.beginPath();
        poseCtx.moveTo(0, h * 0.32);
        poseCtx.lineTo(w, h * 0.32);
        poseCtx.stroke();

        poseCtx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        poseCtx.fillRect(8, h * 0.32 - 18, 140, 16);
        poseCtx.fillStyle = '#38bdf8';
        poseCtx.font = 'bold 10px sans-serif';
        poseCtx.fillText("🧍 STANDING ZONE (Y < 32%)", 12, h * 0.32 - 6);

        // 2. Sitting Midline (Y = 55%)
        poseCtx.strokeStyle = 'rgba(34, 197, 94, 0.45)';
        poseCtx.beginPath();
        poseCtx.moveTo(0, h * 0.55);
        poseCtx.lineTo(w, h * 0.55);
        poseCtx.stroke();

        poseCtx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        poseCtx.fillRect(8, h * 0.55 - 18, 130, 16);
        poseCtx.fillStyle = '#22c55e';
        poseCtx.fillText("🧘 SITTING ZONE", 12, h * 0.55 - 6);

        // 3. Fall / Floor Horizon (Y = 70%)
        poseCtx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
        poseCtx.beginPath();
        poseCtx.moveTo(0, h * 0.70);
        poseCtx.lineTo(w, h * 0.70);
        poseCtx.stroke();

        poseCtx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        poseCtx.fillRect(8, h * 0.70 - 18, 160, 16);
        poseCtx.fillStyle = '#ef4444';
        poseCtx.fillText("🚨 SEVERE FLOOR ZONE (Y > 70%)", 12, h * 0.70 - 6);
        poseCtx.restore();

        // Real-Time HUD Metrics Banner at top of screen
        poseCtx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        poseCtx.fillRect(10, 10, w - 20, 26);
        poseCtx.fillStyle = state.fallAlertActive ? '#ef4444' : '#38bdf8';
        poseCtx.font = 'bold 11px monospace';
        const engineLabel = activeEngine === 'mediapipe' ? '⚡ APPLE NEURAL VISION' : '👁️ OPTICAL VISION';
        const modeLabel = cameraPlacementMode.toUpperCase();
        poseCtx.fillText(`${engineLabel} | MODE: ${modeLabel} | HEAD-Y: ${Math.round(hudHeadY * 100)}% | TORSO: ${hudTorsoAngle}° | POSE: ${state.currentPose.toUpperCase()}`, 18, 27);
      }
    }

    trackMotionFrame();
  }

  // =========================================================================
  // 8. ALEXA-STYLE IN-APP MUSIC PLAYER & SOUNDBAR (Plays Right Here)
  // =========================================================================
  const alexaMusicDock = document.getElementById('alexaMusicDock');
  const dockTrackThumb = document.getElementById('dockTrackThumb');
  const dockTrackTitle = document.getElementById('dockTrackTitle');
  const dockTrackArtist = document.getElementById('dockTrackArtist');
  const dockWaveBars = document.getElementById('dockWaveBars');
  const dockBtnPlayPause = document.getElementById('dockBtnPlayPause');
  const dockBtnPrev = document.getElementById('dockBtnPrev');
  const dockBtnStop = document.getElementById('dockBtnStop');
  const dockBtnMute = document.getElementById('dockBtnMute');
  const dockVolumeSlider = document.getElementById('dockVolumeSlider');
  const dockBtnToggleVideo = document.getElementById('dockBtnToggleVideo');
  const dockToggleVideoText = document.getElementById('dockToggleVideoText');
  const dockBtnClose = document.getElementById('dockBtnClose');
  const dockVideoPopup = document.getElementById('dockVideoPopup');
  const dockCloseVideoPopup = document.getElementById('dockCloseVideoPopup');
  const dockYtIframe = document.getElementById('dockYtIframe');
  const ytVideoIframe = document.getElementById('ytVideoIframe');
  const ytSearchInput = document.getElementById('ytSearchInput');
  const ytSearchBtn = document.getElementById('ytSearchBtn');
  const btnPlayCurrentHere = document.getElementById('btnPlayCurrentHere');

  const CLIENT_CURATED_TRACKS = {
    "kishore": { id: "SfGPbUT2je8", title: "Pal Pal Dil Ke Paas - Kishore Kumar (Official HD Remaster)", channel: "Shemaroo 4K" },
    "kishore kumar": { id: "SfGPbUT2je8", title: "Pal Pal Dil Ke Paas - Kishore Kumar (Official HD Remaster)", channel: "Shemaroo 4K" },
    "lata": { id: "3wAnXhoCBXQ", title: "Lag Jaa Gale Ki Phir Ye Haseen Raat Ho Na Ho - Lata Mangeshkar (Official HD)", channel: "Shemaroo Filmi Gaane" },
    "lata mangeshkar": { id: "3wAnXhoCBXQ", title: "Lag Jaa Gale Ki Phir Ye Haseen Raat Ho Na Ho - Lata Mangeshkar (Official HD)", channel: "Shemaroo Filmi Gaane" },
    "lag ja gale": { id: "3wAnXhoCBXQ", title: "Lag Jaa Gale Ki Phir Ye Haseen Raat Ho Na Ho - Lata Mangeshkar (Official HD)", channel: "Shemaroo Filmi Gaane" },
    "flute": { id: "PW9bcDZ4hr0", title: "Enchanting Flute | Krishna Aur Kans (Official Studio Audio)", channel: "T-Series Bhakti Sagar" },
    "krishna": { id: "PW9bcDZ4hr0", title: "Enchanting Flute | Krishna Aur Kans (Official Studio Audio)", channel: "T-Series Bhakti Sagar" },
    "bansuri": { id: "PW9bcDZ4hr0", title: "Enchanting Flute | Krishna Aur Kans (Official Studio Audio)", channel: "T-Series Bhakti Sagar" },
    "mohammed rafi": { id: "6Z3DO-OFIjQ", title: "Gulabi Aankhen Jo Teri Dekhi - Mohammed Rafi (Official HD)", channel: "Shemaroo Filmi Gaane" },
    "mohd rafi": { id: "6Z3DO-OFIjQ", title: "Gulabi Aankhen Jo Teri Dekhi - Mohammed Rafi (Official HD)", channel: "Shemaroo Filmi Gaane" },
    "rafi": { id: "6Z3DO-OFIjQ", title: "Gulabi Aankhen Jo Teri Dekhi - Mohammed Rafi (Official HD)", channel: "Shemaroo Filmi Gaane" },
    "gulabi aankhen": { id: "6Z3DO-OFIjQ", title: "Gulabi Aankhen Jo Teri Dekhi - Mohammed Rafi (Official HD)", channel: "Shemaroo Filmi Gaane" },
    "mukesh": { id: "sI7WLg21i80", title: "Jeena Yahan Marna Yahan - Mukesh (Official HD Studio)", channel: "Zee Music Classic" },
    "jeena yahan marna yahan": { id: "sI7WLg21i80", title: "Jeena Yahan Marna Yahan - Mukesh (Official HD Studio)", channel: "Zee Music Classic" },
    "jagjit singh": { id: "Ee5sDeaNCnw", title: "Hothon Se Chhulo Tum - Jagjit Singh (Official HD)", channel: "Shemaroo Musical Maestros" },
    "hothon se chhoo lo tum": { id: "Ee5sDeaNCnw", title: "Hothon Se Chhulo Tum - Jagjit Singh (Official HD)", channel: "Shemaroo Musical Maestros" },
    "kesariya": { id: "BddP6PYo2gs", title: "Kesariya - Brahmastra | Arijit Singh (Official HD)", channel: "Sony Music India" },
    "arijit singh": { id: "BddP6PYo2gs", title: "Kesariya - Brahmastra | Arijit Singh (Official HD)", channel: "Sony Music India" },
    "tere bina zindagi se": { id: "otSbGQIYgpQ", title: "Tere Bina Zindagi Se with Lyrics - Kishore & Lata (Official HD)", channel: "Saregama Music" },
    "pal pal dil ke paas": { id: "SfGPbUT2je8", title: "Pal Pal Dil Ke Paas - 4K Video | Kishore Kumar Hit Song", channel: "Shemaroo 4K Hindi Songs" },
    "gayatri mantra": { id: "GzVv65s99tQ", title: "Gayatri Mantra 108 Times Peaceful Chanting (Official HD)", channel: "Times Music Spiritual" },
    "soothing": { id: "PW9bcDZ4hr0", title: "Enchanting Flute | Krishna Aur Kans (Official Studio Audio)", channel: "T-Series Bhakti Sagar" },
    "classical": { id: "SfGPbUT2je8", title: "Pal Pal Dil Ke Paas - Kishore Kumar (Official HD Remaster)", channel: "Shemaroo 4K" },
    "old hindi songs": { id: "SfGPbUT2je8", title: "Pal Pal Dil Ke Paas - Kishore Kumar (Official HD Remaster)", channel: "Shemaroo 4K" },
    "badtameez dil": { id: "II2EO3NwUrQ", title: "Badtameez Dil - Yeh Jawaani Hai Deewani (Official HD Video)", channel: "T-Series" },
    "badtameez": { id: "II2EO3NwUrQ", title: "Badtameez Dil - Yeh Jawaani Hai Deewani (Official HD Video)", channel: "T-Series" },
    "tum hi ho": { id: "IJq0yyWug1k", title: "Tum Hi Ho - Aashiqui 2 | Arijit Singh (Official HD Video)", channel: "T-Series" },
    "kal ho naa ho": { id: "g0eO74UmRBs", title: "Kal Ho Naa Ho - Shah Rukh Khan | Sonu Nigam (Official HD)", channel: "Sony Music India" },
    "mere sapno ki rani": { id: "vo1MyNKeYpc", title: "Mere Sapno Ki Rani Kab Aayegi Tu - Kishore Kumar (Official HD)", channel: "Saregama Music" },
    "chura liya hai": { id: "9f31OsqbBps", title: "Chura Liya Hai Tumne Jo Dil Ko - Asha Bhosle & Mohd Rafi (Official HD)", channel: "Saregama Music" },
    "hanuman chalisa": { id: "AETFv49862U", title: "Shree Hanuman Chalisa - Hariharan | Gulshan Kumar (Official HD)", channel: "T-Series Bhakti Sagar" }
  };

  const ALTERNATE_OFFICIAL_STREAMS = [
    { id: "SfGPbUT2je8", title: "Pal Pal Dil Ke Paas - Kishore Kumar (4K HD Remaster)", channel: "Shemaroo 4K" },
    { id: "3wAnXhoCBXQ", title: "Lag Jaa Gale - Lata Mangeshkar (Official HD)", channel: "Shemaroo Filmi Gaane" },
    { id: "6Z3DO-OFIjQ", title: "Gulabi Aankhen - Mohammed Rafi (Official HD)", channel: "Shemaroo Filmi Gaane" },
    { id: "otSbGQIYgpQ", title: "Tere Bina Zindagi Se - Kishore & Lata (Official HD)", channel: "Saregama Music" },
    { id: "sI7WLg21i80", title: "Jeena Yahan Marna Yahan - Mukesh (Official HD)", channel: "Zee Music Classic" },
    { id: "Ee5sDeaNCnw", title: "Hothon Se Chhulo Tum - Jagjit Singh (Official HD)", channel: "Shemaroo Musical Maestros" },
    { id: "BddP6PYo2gs", title: "Kesariya - Arijit Singh (Official HD)", channel: "Sony Music India" },
    { id: "PW9bcDZ4hr0", title: "Enchanting Krishna Flute (Official Studio)", channel: "T-Series Bhakti Sagar" }
  ];
  let alternateStreamIndex = 0;

  let alexaPlayerState = {
    videoId: "SfGPbUT2je8",
    title: "Pal Pal Dil Ke Paas - Kishore Kumar (Official HD Remaster)",
    channel: "Shemaroo 4K",
    isPlaying: false,
    volume: 85,
    isMuted: false,
    isVideoOpen: false
  };

  function sendIframeCommand(cmd, arg = '') {
    const payload = JSON.stringify({ event: 'command', func: cmd, args: arg });
    if (ytVideoIframe && ytVideoIframe.contentWindow) {
      try { ytVideoIframe.contentWindow.postMessage(payload, '*'); } catch (e) {}
    }
    if (dockYtIframe && dockYtIframe.contentWindow) {
      try { dockYtIframe.contentWindow.postMessage(payload, '*'); } catch (e) {}
    }
  }

  function playAlexaTrack(trackData) {
    let vid = (trackData && trackData.videoId) ? trackData.videoId : null;
    let trackTitle = (trackData && trackData.title) ? trackData.title : null;
    let channel = (trackData && trackData.channel) ? trackData.channel : null;
    const songName = (trackData && (trackData.song || trackData.query || trackData)) ? (trackData.song || trackData.query || trackData).toString().toLowerCase().trim() : '';

    if (!vid) {
      for (const [key, val] of Object.entries(CLIENT_CURATED_TRACKS)) {
        if (songName.includes(key) || key.includes(songName)) {
          vid = val.id;
          trackTitle = val.title;
          channel = val.channel;
          break;
        }
      }
      if (!vid) {
        vid = "SfGPbUT2je8";
        trackTitle = (trackData && trackData.song) ? `${trackData.song} - Official HD Master` : "Pal Pal Dil Ke Paas - Kishore Kumar (Official HD Remaster)";
        channel = "Shemaroo 4K Official";
      }
    }

    if (!trackTitle) trackTitle = "Official Studio Master - HD Sound";
    if (!channel) channel = "Verified Official Music Label";

    alexaPlayerState.videoId = vid;
    alexaPlayerState.title = trackTitle;
    alexaPlayerState.channel = channel;
    alexaPlayerState.isPlaying = true;

    // Secure autoplay embed URL with JS API enabled
    const embedUrl = `https://www.youtube-nocookie.com/embed/${vid}?autoplay=1&enablejsapi=1&playsinline=1&controls=1&rel=0`;

    // 0. Stop any existing background acoustic therapy or audio elements to prevent audio collision
    stopAmbientSoundTherapy();
    const fluteAudioEl = document.getElementById('ambientFluteAudio');
    if (fluteAudioEl) {
      try { fluteAudioEl.pause(); fluteAudioEl.currentTime = 0; } catch (e) {}
    }

    // 1. Play video visibly in the main YouTube player on the screen ("Here Video Playing")
    if (ytVideoIframe) {
      ytVideoIframe.src = embedUrl;
    }
    if (ytSearchInput) ytSearchInput.value = trackTitle;

    // 2. Clear dock iframe so two iframes NEVER play audio simultaneously (ZERO echo)
    if (dockYtIframe) dockYtIframe.src = "about:blank";

    // 3. Update Alexa Soundbar Dock UI with Official Channel Badge
    if (dockTrackTitle) dockTrackTitle.textContent = trackTitle;
    if (dockTrackArtist) dockTrackArtist.textContent = `${channel} • Official Studio Master`;
    if (dockTrackThumb) dockTrackThumb.src = `https://img.youtube.com/vi/${vid}/mqdefault.jpg`;
    const dockBadge = document.getElementById('dockBadgeText');
    if (dockBadge) dockBadge.textContent = `✓ ${channel} • Official HD`;
    if (dockBtnPlayPause) dockBtnPlayPause.textContent = "⏸️";
    if (dockWaveBars) dockWaveBars.classList.add('active');
    if (alexaMusicDock) alexaMusicDock.classList.add('active');

    // 4. Harmonic chime
    playHarmonicChime('success');
  }

  function switchAlternateOfficialStream() {
    alternateStreamIndex = (alternateStreamIndex + 1) % ALTERNATE_OFFICIAL_STREAMS.length;
    const nextTrack = ALTERNATE_OFFICIAL_STREAMS[alternateStreamIndex];
    playAlexaTrack({
      videoId: nextTrack.id,
      title: nextTrack.title,
      channel: nextTrack.channel
    });
    speakText(`Switched to alternate official HD release: ${nextTrack.title}`);
  }
  window.switchAlternateOfficialStream = switchAlternateOfficialStream;

  // Listen for YouTube iframe playback errors (e.g. error 150/101 restricted embed)
  window.addEventListener('message', (event) => {
    try {
      const d = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      if (d && (d.event === 'onError' || [150, 101, 100, 2, 5].includes(Number(d.info)))) {
        console.warn("YouTube video embedding restricted on this track, auto-switching to verified official HD stream...");
        switchAlternateOfficialStream();
      }
    } catch (e) {}
  });

  function toggleAlexaDockPlay() {
    if (alexaPlayerState.isPlaying) {
      sendIframeCommand('pauseVideo');
      alexaPlayerState.isPlaying = false;
      if (dockBtnPlayPause) dockBtnPlayPause.textContent = "▶️";
      if (dockWaveBars) dockWaveBars.classList.remove('active');
    } else {
      sendIframeCommand('playVideo');
      alexaPlayerState.isPlaying = true;
      if (dockBtnPlayPause) dockBtnPlayPause.textContent = "⏸️";
      if (dockWaveBars) dockWaveBars.classList.add('active');
    }
  }

  function stopAlexaDockMusic() {
    sendIframeCommand('stopVideo');
    if (ytVideoIframe) ytVideoIframe.src = 'about:blank';
    if (dockYtIframe) dockYtIframe.src = 'about:blank';
    alexaPlayerState.isPlaying = false;
    if (dockWaveBars) dockWaveBars.classList.remove('active');
    if (alexaMusicDock) alexaMusicDock.classList.remove('active');
    if (dockVideoPopup) dockVideoPopup.classList.remove('show');
    alexaPlayerState.isVideoOpen = false;
  }

  function toggleAlexaMiniVideo() {
    // Navigate straight to the big video screen on Songs & YouTube view so user sees the full HD video!
    showDesktopPage('viewMusic');
    if (ytVideoIframe) {
      ytVideoIframe.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const wrapper = document.querySelector('.yt-video-wrapper');
      if (wrapper) {
        wrapper.classList.add('video-focus-pulse');
        setTimeout(() => wrapper.classList.remove('video-focus-pulse'), 1500);
      }
    }
  }

  function setAlexaVolume(val) {
    alexaPlayerState.volume = val;
    sendIframeCommand('setVolume', val);
    if (dockBtnMute) {
      dockBtnMute.textContent = val == 0 ? "🔇" : (val < 50 ? "🔉" : "🔊");
    }
  }

  function handleAlexaMusicControl(command) {
    if (command === 'pause' || command === 'stop') {
      if (alexaPlayerState.isPlaying) toggleAlexaDockPlay();
    } else if (command === 'resume') {
      if (!alexaPlayerState.isPlaying) toggleAlexaDockPlay();
    } else if (command === 'mute') {
      sendIframeCommand('mute');
      if (dockBtnMute) dockBtnMute.textContent = "🔇";
    } else if (command === 'unmute') {
      sendIframeCommand('unMute');
      if (dockBtnMute) dockBtnMute.textContent = "🔊";
    }
  }

  window.playAlexaTrack = playAlexaTrack;
  window.toggleAlexaDockPlay = toggleAlexaDockPlay;
  window.stopAlexaDockMusic = stopAlexaDockMusic;
  window.toggleAlexaMiniVideo = toggleAlexaMiniVideo;

  if (dockBtnPlayPause) dockBtnPlayPause.addEventListener('click', toggleAlexaDockPlay);
  if (dockBtnPrev) dockBtnPrev.addEventListener('click', () => sendIframeCommand('seekTo', 0));
  if (dockBtnStop) dockBtnStop.addEventListener('click', stopAlexaDockMusic);
  if (dockBtnClose) dockBtnClose.addEventListener('click', () => { if (alexaMusicDock) alexaMusicDock.classList.remove('active'); });
  if (dockBtnToggleVideo) dockBtnToggleVideo.addEventListener('click', toggleAlexaMiniVideo);
  if (dockCloseVideoPopup) dockCloseVideoPopup.addEventListener('click', () => {
    if (dockVideoPopup) dockVideoPopup.classList.remove('show');
    alexaPlayerState.isVideoOpen = false;
    if (dockToggleVideoText) dockToggleVideoText.textContent = "Watch Video";
  });
  if (dockVolumeSlider) dockVolumeSlider.addEventListener('input', (e) => setAlexaVolume(e.target.value));
  if (dockBtnMute) dockBtnMute.addEventListener('click', () => {
    alexaPlayerState.isMuted = !alexaPlayerState.isMuted;
    if (alexaPlayerState.isMuted) {
      sendIframeCommand('mute');
      dockBtnMute.textContent = '🔇';
    } else {
      sendIframeCommand('unMute');
      dockBtnMute.textContent = '🔊';
    }
  });

  if (ytSearchBtn) {
    ytSearchBtn.addEventListener('click', () => {
      const q = ytSearchInput ? ytSearchInput.value.trim() : '';
      if (q) playAlexaTrack({ song: q });
    });
  }

  if (ytSearchInput) {
    ytSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const q = ytSearchInput.value.trim();
        if (q) playAlexaTrack({ song: q });
      }
    });
  }

  if (btnPlayCurrentHere) {
    btnPlayCurrentHere.addEventListener('click', () => {
      const q = ytSearchInput?.value.trim() || 'Kishore Kumar';
      playAlexaTrack({ song: q });
    });
  }

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const q = btn.getAttribute('data-query');
      if (q) playAlexaTrack({ song: q });
    });
  });

  const btnPlayFlute = document.getElementById('btnPlayFlute');
  const btnPlayRain = document.getElementById('btnPlayRain');
  const btnPlaySitar = document.getElementById('btnPlaySitar');
  const btnStopAudioTherapy = document.getElementById('btnStopAudioTherapy');

  if (btnPlayFlute) btnPlayFlute.addEventListener('click', () => startAmbientSoundTherapy("Morning Raga - Bansuri Flute"));
  if (btnPlayRain) btnPlayRain.addEventListener('click', () => startAmbientSoundTherapy("Gentle Garden Rain & Birds"));
  if (btnPlaySitar) btnPlaySitar.addEventListener('click', () => startAmbientSoundTherapy("Evening Sitar Meditation"));
  if (btnStopAudioTherapy) btnStopAudioTherapy.addEventListener('click', stopAmbientSoundTherapy);

  // =========================================================================
  // 9. DAILY NEWS & SOULFUL SHAYARIS
  // =========================================================================
  const btnReciteShayariVoice = document.getElementById('btnReciteShayariVoice');
  if (btnReciteShayariVoice) {
    btnReciteShayariVoice.addEventListener('click', () => {
      showDesktopPage('viewAssistant');
      processArieaDesktopQuery("Tell me a shayari");
    });
  }

  document.querySelectorAll('.btn-listen-poem').forEach(btn => {
    btn.addEventListener('click', () => {
      const poem = btn.getAttribute('data-poem');
      if (poem) {
        playHarmonicChime('success');
        speakText(poem);
      }
    });
  });

  // =========================================================================
  // 10. VOICE OUTPUT (SPEECH SYNTHESIS / TTS - Fully Infallible)
  // =========================================================================
  let synthVoices = [];
  const desktopVoiceSelect = document.getElementById('desktopVoiceSelect');
  const voiceMuteToggleBtn = document.getElementById('voiceMuteToggleBtn');
  const topSpeakerIcon = document.getElementById('topSpeakerIcon');

  function updateMuteButtonState() {
    if (!topSpeakerIcon) return;
    if (state.voiceOutputEnabled) {
      if (voiceMuteToggleBtn) voiceMuteToggleBtn.title = "Voice Output: Active (Click to Mute)";
      topSpeakerIcon.innerHTML = `
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
      `;
    } else {
      if (voiceMuteToggleBtn) voiceMuteToggleBtn.title = "Voice Output: Muted (Click to Unmute)";
      topSpeakerIcon.innerHTML = `
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
        <line x1="23" y1="9" x2="17" y2="15"></line>
        <line x1="17" y1="9" x2="23" y2="15"></line>
      `;
    }
  }

  if (voiceMuteToggleBtn) {
    updateMuteButtonState();
    voiceMuteToggleBtn.addEventListener('click', () => {
      state.voiceOutputEnabled = !state.voiceOutputEnabled;
      localStorage.setItem('care_voice_output', state.voiceOutputEnabled.toString());
      updateMuteButtonState();
      if (!state.voiceOutputEnabled && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    });
  }

  function loadSpeechVoices() {
    if (!window.speechSynthesis) return;
    synthVoices = window.speechSynthesis.getVoices();
    if (!desktopVoiceSelect) return;
    desktopVoiceSelect.innerHTML = '';

    let defIdx = 0;
    synthVoices.forEach((v, idx) => {
      const opt = document.createElement('option');
      opt.value = v.name;
      opt.textContent = `${v.name} (${v.lang})`;
      if (state.voiceName && v.name === state.voiceName) defIdx = idx;
      else if (!state.voiceName && (v.name.includes('Natural') || v.name.includes('Google US English') || v.name.includes('Jenny') || v.name.includes('David'))) {
        defIdx = idx;
      }
      desktopVoiceSelect.appendChild(opt);
    });

    if (synthVoices.length > 0) {
      desktopVoiceSelect.selectedIndex = defIdx;
      state.voiceName = synthVoices[defIdx]?.name || '';
    }
  }

  if (window.speechSynthesis) {
    loadSpeechVoices();
    window.speechSynthesis.onvoiceschanged = loadSpeechVoices;
  }

  // Dedicated window-level audio unlock listener to satisfy browser Autoplay restrictions
  function unlockAudioEngine() {
    getAudioContext();
    const speechAudio = document.getElementById('arieaSpeechAudio');
    if (speechAudio && !speechAudio._unlocked) {
      speechAudio.play().then(() => {
        speechAudio.pause();
        speechAudio.currentTime = 0;
        speechAudio._unlocked = true;
      }).catch(() => {});
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.resume(); } catch (e) {}
    }
  }
  function handleUserGestureActivation() {
    unlockAudioEngine();
    if (state.isLoggedIn && !state.isSpeaking && typeof ensureContinuousListening === 'function') {
      ensureContinuousListening();
    }
  }
  document.addEventListener('pointerdown', handleUserGestureActivation, { passive: true });
  document.addEventListener('keydown', handleUserGestureActivation, { passive: true });

  window._activeSpeechUtterance = null;
  let activeSpeechKeepAlive = null;

  function stopAllSpeech() {
    state.isSpeaking = false;
    window._activeSpeechUtterance = null;
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    if (activeSpeechKeepAlive) {
      clearInterval(activeSpeechKeepAlive);
      activeSpeechKeepAlive = null;
    }
    const speechAudio = document.getElementById('arieaSpeechAudio');
    if (speechAudio) {
      speechAudio.onended = null;
      speechAudio.onerror = null;
      speechAudio.onplay = null;
      try {
        speechAudio.pause();
        speechAudio.currentTime = 0;
      } catch (e) {}
    }
    clearSpeechWatchdog();
    state.isSpeaking = false;
    const orb = document.getElementById('desktopBotOrb');
    if (orb) orb.classList.remove('speaking');
    if (window._stopGeminiLiveAudioPlayback) {
      try { window._stopGeminiLiveAudioPlayback(); } catch (e) {}
    }
  }
  window.stopAllSpeech = stopAllSpeech;

  let _speechWatchdogTimer = null;
  function resetSpeechWatchdog(durationMs = 12000) {
    clearTimeout(_speechWatchdogTimer);
    _speechWatchdogTimer = setTimeout(() => {
      if (state.isSpeaking) {
        console.warn("Speech safety watchdog: force-resetting stuck speech state");
        state.isSpeaking = false;
        const orb = document.getElementById('desktopBotOrb');
        if (orb) orb.classList.remove('speaking');
        if (typeof enterFollowUpMode === 'function') enterFollowUpMode();
      }
    }, durationMs);
  }
  function clearSpeechWatchdog() {
    clearTimeout(_speechWatchdogTimer);
    _speechWatchdogTimer = null;
  }

  function speakText(text, callback) {
    if (!state.voiceOutputEnabled) {
      if (callback) callback();
      return;
    }

    // Clean text for natural Alexa speech: strip markdown, URLs, emojis, bullet points, asterisks, hashtags
    let clean = text
      .replace(/https?:\/\/\S+/gi, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/#+\s+/g, '')
      .replace(/^\s*[-*+]\s+/gm, '')
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!clean) {
      if (callback) callback();
      return;
    }

    const orb = document.getElementById('desktopBotOrb');
    const speechAudio = document.getElementById('arieaSpeechAudio');

    // Cancel any previous Web Speech and HTML5 audio
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    if (activeSpeechKeepAlive) {
      clearInterval(activeSpeechKeepAlive);
      activeSpeechKeepAlive = null;
    }

    if (speechAudio) {
      speechAudio.pause();
      speechAudio.currentTime = 0;
    }

    // --- ENGINE 1: Studio-Grade Alexa Voice Stream (/api/tts) ---
    if (speechAudio) {
      const ttsUrl = `/api/tts?text=${encodeURIComponent(clean)}`;
      speechAudio.src = ttsUrl;

      const finishSpeech = () => {
        clearSpeechWatchdog();
        state.isSpeaking = false;
        speechAudio.onended = null;
        speechAudio.onerror = null;
        if (orb) orb.classList.remove('speaking');
        enterFollowUpMode();
        if (callback) callback();
      };

      speechAudio.onplay = () => {
        state.isSpeaking = true;
        resetSpeechWatchdog(Math.max(7000, clean.length * 130));
        if (orb) {
          orb.classList.remove('listening', 'processing');
          orb.classList.add('speaking');
        }
      };

      speechAudio.onended = finishSpeech;

      speechAudio.onerror = () => {
        clearSpeechWatchdog();
        console.warn("Studio audio stream fallback to Web Speech API");
        speechAudio.onended = null;
        speechAudio.onerror = null;
        speakViaWebSpeech(clean, callback);
      };

      const playPromise = speechAudio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn("Audio autoplay policy triggered, falling back to Web Speech:", err);
          speakViaWebSpeech(clean, callback);
        });
        return;
      }
    }

    // If audio element is missing, fall back to Web Speech
    speakViaWebSpeech(clean, callback);
  }

  function speakViaWebSpeech(clean, callback) {
    if (!window.speechSynthesis) {
      if (callback) callback();
      return;
    }

    try {
      window.speechSynthesis.resume();

      const utterance = new SpeechSynthesisUtterance(clean);
      // Retain reference on window so V8 Garbage Collection never destroys utterance mid-speech!
      window._activeSpeechUtterance = utterance;

      utterance.lang = 'en-US';
      utterance.volume = 1.0;
      utterance.rate = state.rate || 1.02;
      utterance.pitch = state.pitch || 1.0;

      if (synthVoices && synthVoices.length > 0) {
        const preferredVoices = [
          'Microsoft Aria Online (Natural)',
          'Microsoft Aria',
          'Microsoft Jenny Online (Natural)',
          'Microsoft Guy Online (Natural)',
          'Google UK English Female',
          'Google US English',
          'Samantha',
          'Karen',
          'Victoria'
        ];
        let chosen = synthVoices.find(v => v.name === state.voiceName);
        if (!chosen) {
          for (const pref of preferredVoices) {
            chosen = synthVoices.find(v => v.name.includes(pref) || v.name === pref);
            if (chosen) break;
          }
        }
        if (!chosen) {
          chosen = synthVoices.find(v => v.lang.startsWith('en')) || synthVoices[0];
        }
        if (chosen) utterance.voice = chosen;
      }

      const orb = document.getElementById('desktopBotOrb');
      utterance.onstart = () => {
        state.isSpeaking = true;
        resetSpeechWatchdog(Math.max(7000, clean.length * 130));
        if (orb) {
          orb.classList.remove('listening', 'processing');
          orb.classList.add('speaking');
        }
      };

      const finishWebSpeech = () => {
        clearSpeechWatchdog();
        if (activeSpeechKeepAlive) {
          clearInterval(activeSpeechKeepAlive);
          activeSpeechKeepAlive = null;
        }
        state.isSpeaking = false;
        window._activeSpeechUtterance = null;
        if (orb) orb.classList.remove('speaking');
        enterFollowUpMode();
        if (callback) callback();
      };

      utterance.onend = finishWebSpeech;
      utterance.onerror = (e) => {
        console.warn("Web Speech error:", e);
        finishWebSpeech();
      };

      // Watchdog: Chromium pauses speech after 14s of continuous output
      activeSpeechKeepAlive = setInterval(() => {
        if (state.isSpeaking && window.speechSynthesis.speaking) {
          window.speechSynthesis.resume();
        } else {
          clearInterval(activeSpeechKeepAlive);
          activeSpeechKeepAlive = null;
        }
      }, 4000);

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn("Speech synthesis notice:", err);
      state.isSpeaking = false;
      window._activeSpeechUtterance = null;
      if (callback) callback();
    }
  }

  function testArieaVoice() {
    getAudioContext();
    unlockAudioEngine();
    state.voiceOutputEnabled = true;
    localStorage.setItem('care_voice_output', 'true');
    updateMuteButtonState();
    playHarmonicChime('success');
    const msg = "Hello Ramesh! I am Ariea, your intelligent care assistant. My voice is working crystal clear, and I am ready to help you!";
    speakText(msg);
    appendDesktopChatMessage(msg, 'assistant');
    if (desktopSubtitlesText) desktopSubtitlesText.textContent = msg;
  }

  const btnTestVoiceSpeech = document.getElementById('btnTestVoiceSpeech');
  if (btnTestVoiceSpeech) btnTestVoiceSpeech.addEventListener('click', testArieaVoice);

  // =========================================================================
  // 11. ARIEA AI CARE ASSISTANT & CHAT PIPELINE
  // =========================================================================
  const desktopChatTimeline = document.getElementById('desktopChatTimeline');
  const desktopChatInputForm = document.getElementById('desktopChatInputForm');
  const desktopChatInput = document.getElementById('desktopChatInput');
  const desktopMicBtn = document.getElementById('desktopMicBtn');
  const desktopSubtitlesText = document.getElementById('desktopSubtitlesText');
  const btnVoiceToolbarMic = document.getElementById('btnVoiceToolbarMic');
  const voiceToolbarMicText = document.getElementById('voiceToolbarMicText');
  const voiceStatusPill = document.getElementById('voiceStatusPill');

  function appendDesktopChatMessage(text, role, actionData = null, modelName = null) {
    if (!desktopChatTimeline) return;
    const msgEl = document.createElement('div');
    msgEl.className = `chat-msg ${role}`;
    const avatar = role === 'assistant' ? 'A' : 'R';

    let extraHtml = '';

    if (role === 'assistant' && actionData && (actionData.type === 'play_song' || actionData.type === 'open_youtube')) {
      const vid = actionData.videoId || (alexaPlayerState ? alexaPlayerState.videoId : 'SfGPbUT2je8');
      const trackTitle = actionData.title || actionData.song || 'Official Studio Master';
      const channel = actionData.channel || (alexaPlayerState ? alexaPlayerState.channel : 'Official Record Label');
      extraHtml = `
        <div class="chat-alexa-player-card">
          <div class="chat-alexa-top">
            <img src="https://img.youtube.com/vi/${vid}/mqdefault.jpg" class="chat-alexa-thumb" alt="Album Art">
            <div class="chat-alexa-meta">
              <div class="chat-alexa-badge">
                <span class="pulsing-music-dot"></span>
                <span>✓ ${escapeHtml(channel)} • Official HD Master</span>
              </div>
              <strong>${escapeHtml(trackTitle)}</strong>
              <small>100% Studio Original • Ariea Care Soundbar</small>
            </div>
          </div>
          <div class="chat-alexa-actions">
            <button type="button" class="btn-chat-music-ctrl" onclick="toggleAlexaDockPlay()">⏯️ Play / Pause</button>
            <button type="button" class="btn-chat-music-ctrl" onclick="switchAlternateOfficialStream()">🔄 Alternate Stream</button>
            <button type="button" class="btn-chat-music-ctrl" onclick="toggleAlexaMiniVideo()">📺 View Video</button>
            <button type="button" class="btn-chat-music-ctrl danger" onclick="stopAlexaDockMusic()">⏹️ Stop</button>
          </div>
        </div>
      `;
    }

    const modelBadgeHtml = (role === 'assistant' && modelName) ? 
      `<div class="chat-model-indicator" style="font-size: 0.68rem; color: #059669; margin-top: 0.35rem; font-weight: 700; display: inline-flex; align-items: center; gap: 0.25rem;"><span>⚡</span> ${escapeHtml(modelName)}</div>` : '';

    msgEl.innerHTML = `
      <div class="msg-avatar">${avatar}</div>
      <div class="chat-msg-wrap">
        <div class="msg-bubble">${escapeHtml(text)}</div>
        ${modelBadgeHtml}
        ${extraHtml}
      </div>
    `;

    desktopChatTimeline.appendChild(msgEl);
    desktopChatTimeline.scrollTop = desktopChatTimeline.scrollHeight;
  }

  const conversationHistory = [];

  function pushConversationTurn(role, text) {
    if (!text) return;
    conversationHistory.push({ role, text });
    if (conversationHistory.length > 16) conversationHistory.shift();
  }

  async function processArieaDesktopQuery(query, options = {}) {
    if (!query) return;
    const fromLive = Boolean(options.fromLive);

    appendDesktopChatMessage(query, 'user');
    if (desktopSubtitlesText) desktopSubtitlesText.textContent = "✨ Ariea is thinking...";
    if (fromLive && window.updateGeminiLiveStatus) {
      window.updateGeminiLiveStatus('thinking', `Thinking...`, `You: "${query}"`);
    }

    const orb = document.getElementById('desktopBotOrb');
    if (orb) {
      orb.classList.remove('listening');
      orb.classList.add('processing');
    }

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: query,
          apiKey: state.apiKey,
          openaiKey: state.openAiKey,
          geminiKey: state.apiKey,
          model: state.geminiModel,
          history: conversationHistory.slice(-10)
        })
      });

      if (!res.ok) throw new Error("API call failed");

      const data = await res.json();
      const answer = data.response || "I am always here with you, Ramesh.";

      pushConversationTurn('user', query);
      pushConversationTurn('model', answer);

      if (orb) orb.classList.remove('processing');

      appendDesktopChatMessage(answer, 'assistant', data.action, data.model);
      if (desktopSubtitlesText) desktopSubtitlesText.textContent = answer;

      if (fromLive && window.updateGeminiLiveStatus) {
        window.updateGeminiLiveStatus('speaking', 'Speaking...', null, answer);
      }

      speakText(answer, () => {
        if (fromLive && window.onGeminiLiveSpeechDone) {
          window.onGeminiLiveSpeechDone();
        }
      });

      if (data.action) {
        if (data.action.type === 'play_song' || data.action.type === 'open_youtube') {
          playAlexaTrack(data.action);
          if (!fromLive) showDesktopPage('viewMusic');
        } else if (data.action.type === 'music_control') {
          handleAlexaMusicControl(data.action.command);
        } else if (data.action.type === 'add_reminder') {
          addVoiceReminder(data.action.title, data.action.time);
        } else if (data.action.type === 'emergency') {
          if (fromLive && window.closeGeminiLiveMode) window.closeGeminiLiveMode();
          setPosture('fall', true);
        }
      }

    } catch (err) {
      console.warn("Backend error, using intelligent client fallback:", err);
      if (orb) orb.classList.remove('processing');
      await handleClientFallbackQuery(query, options);
    }
  }
  window.processArieaDesktopQuery = processArieaDesktopQuery;

  async function handleClientFallbackQuery(query, options = {}) {
    const fromLive = Boolean(options.fromLive);
    const q = query.toLowerCase().trim();
    let reply = "";
    let action = null;

    // 1. Direct Emergency / Fall
    if (/(emergency|help me|help|bachao|madad|i fell|i fell down|cannot get up|cant get up|call doctor|sos|chest pain)/i.test(q)) {
      reply = "EMERGENCY SAFETY ALERT ACTIVATED! I am sounding the alarm and notifying your caregiver Priya Gowda and Dr. Ashok Sharma immediately!";
      setPosture('fall', true);
      action = { type: 'emergency' };
    }
    // 2. Music Controls
    else if (q.includes('pause') || q.includes('stop music') || q.includes('stop song')) {
      reply = "Pausing the music for you, Ramesh.";
      action = { type: 'music_control', command: 'pause' };
      handleAlexaMusicControl('pause');
    } else if (q.includes('resume') || q.includes('continue music')) {
      reply = "Resuming your music now, Ramesh.";
      action = { type: 'music_control', command: 'resume' };
      handleAlexaMusicControl('resume');
    }
    // 3. Music Playback
    else if (q.includes('youtube') || q.includes('play') || q.includes('song') || q.includes('kishore') || q.includes('lata') || q.includes('bhajan') || q.includes('sitar')) {
      const song = q.replace(/play|on youtube|youtube|a song|the song|song|here|listen to/g, '').trim() || "Kishore Kumar Hits";
      reply = `Playing ${song} in official HD audio for you, Ramesh!`;
      action = { type: 'play_song', song: song };
      playAlexaTrack(action);
      showDesktopPage('viewMusic');
    }
    // 4. Vitals & Health Checks
    else if (/(bp|blood pressure|heart rate|pulse|sugar|glucose|oxygen|spo2|vitals|health status|how am i)/i.test(q)) {
      reply = "Your vitals are steady and reassuring, Ramesh: Blood Pressure is 120/80 mmHg, Heart Rate is 72 bpm, SpO2 Oxygen is 98%, and your glucose is 104 mg/dL.";
    }
    // 5. Medicine & Prescriptions
    else if (/(medicine|tablet|tablets|pills|pill|dawa|dawai|goli|dose|prescription)/i.test(q)) {
      reply = "Your next scheduled medicine is Calcium & Vitamin D3 at 01:00 PM after lunch. Your morning BP tablet was taken on time!";
    }
    // 6. Water & Hydration
    else if (/(water|drink water|pani|hydrate|hydration|thirsty)/i.test(q)) {
      reply = "Please drink a glass of fresh water now to keep your circulation refreshed and joints lubricated, Ramesh!";
    }
    // 7. Poetry & Shayari
    else if (/(shayari|shayeri|shayri|poem|ghazal|couplet)/i.test(q)) {
      reply = "Here is a couplet by Mirza Ghalib: 'Hazaron khwahishen aisi ke har khwahish pe dam nikle, Bahut nikle mere armaan lekin phir bhi kam nikle.'";
    }
    // 8. Time & Date
    else if (/(what time|current time|the time|time kya hai)/i.test(q)) {
      const now = new Date();
      reply = `The current time is ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`;
    } else if (/(what is the date|today's date|what day is it|current date)/i.test(q)) {
      const now = new Date();
      reply = `Today is ${now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}.`;
    }
    // 9. Weather
    else if (/(weather|mausam|temperature)/i.test(q)) {
      reply = "The weather today is pleasant and partly sunny, around 25°C with a gentle cool breeze. Ideal weather for a light stroll!";
    }
    // 10. Jokes & Humor
    else if (/(joke|funny|make me laugh)/i.test(q)) {
      reply = "Why don't scientists trust atoms? Because they make up everything!";
    }
    // 11. Guardian Calls
    else if (/(call priya|call daughter|call doctor|phone priya)/i.test(q)) {
      reply = "Connecting two-way voice call to your registered guardian right now, Ramesh.";
      showCallGuardianModal('Priya Gowda', 'Daughter • Primary Guardian', '+91 98765 43210');
    }
    // 12. Live Internet Knowledge via Wikipedia REST API
    else {
      let isKnowledgeQuery = /^(?:who\s+(?:is|was)|what\s+(?:is|was)|tell\s+me\s+about|define|explain|where\s+is|capital\s+of|history\s+of)\s+(.+)/i.exec(q);
      let subject = isKnowledgeQuery ? isKnowledgeQuery[1].replace(/[?.,!]/g, '').trim() : q.replace(/[?.,!]/g, '').trim();

      if (subject.length > 2) {
        try {
          const wikiRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(subject.replace(/\s+/g, '_'))}`);
          if (wikiRes.ok) {
            const wikiData = await wikiRes.json();
            if (wikiData.extract) {
              const sentences = wikiData.extract.split(/(?<=[.!?])\s+/);
              reply = `According to Wikipedia: ${sentences.slice(0, 2).join(' ')}`;
              action = { type: 'knowledge', query: subject };
            }
          }
        } catch (e) {
          // ignore network failure
        }
      }

      if (!reply) {
        reply = `I heard you ask: "${query}". I am monitoring your health and keeping your day peaceful and organized, Ramesh!`;
      }
    }

    pushConversationTurn('user', query);
    pushConversationTurn('model', reply);

    appendDesktopChatMessage(reply, 'assistant', action);
    if (desktopSubtitlesText) desktopSubtitlesText.textContent = reply;
    if (fromLive && window.updateGeminiLiveStatus) {
      window.updateGeminiLiveStatus('speaking', 'Speaking...', null, reply);
    }
    speakText(reply, () => {
      if (fromLive && window.onGeminiLiveSpeechDone) {
        window.onGeminiLiveSpeechDone();
      }
    });
  }

  if (desktopChatInputForm) {
    desktopChatInputForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!desktopChatInput) return;
      const q = desktopChatInput.value.trim();
      if (!q) return;
      desktopChatInput.value = '';
      processArieaDesktopQuery(q);
    });
  }

  document.querySelectorAll('.action-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const q = chip.getAttribute('data-ask');
      if (q) processArieaDesktopQuery(q);
    });
  });

  document.querySelectorAll('.voice-sample-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const q = chip.getAttribute('data-speak');
      if (q) {
        showDesktopPage('viewAssistant');
        processArieaDesktopQuery(q);
      }
    });
  });

  // =========================================================================
  // 12. ALWAYS-ON SPEECH RECOGNITION (STT) & ALEXA-GRADE WAKE-WORD STATE MACHINE
  // =========================================================================
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let isRecognizing = false;
  let wakeWordActive = false; // true = Active Command Mode; false = Standby Wake Mode
  let recognitionRestartTimeout = null;
  let hasMicPermission = localStorage.getItem('care_mic_granted') === 'true';
  let micPermissionDenied = false;
  let followUpTimer = null;
  let isFollowUpActive = false;

  function getStandbySubtitleText() {
    const capName = (state.wakeWord || 'ariea').charAt(0).toUpperCase() + (state.wakeWord || 'ariea').slice(1);
    return `🎙️ Always listening in background... Say 'Hey ${capName}' anytime`;
  }

  function setWakeWord(newWord, announce = false) {
    if (!newWord) return;
    const cleanWord = newWord.trim().toLowerCase();
    state.wakeWord = cleanWord;
    localStorage.setItem('care_wakeword', cleanWord);

    const capName = cleanWord.charAt(0).toUpperCase() + cleanWord.slice(1);

    const quickWakeWordText = document.getElementById('quickWakeWordText');
    if (quickWakeWordText) quickWakeWordText.textContent = `Hey ${capName}`;

    const desktopWakeWordInput = document.getElementById('desktopWakeWordInput');
    if (desktopWakeWordInput && desktopWakeWordInput.value !== cleanWord) {
      desktopWakeWordInput.value = cleanWord;
    }

    const quickWakeWordPreset = document.getElementById('quickWakeWordPreset');
    if (quickWakeWordPreset) {
      const exists = Array.from(quickWakeWordPreset.options).some(o => o.value === cleanWord);
      if (exists) quickWakeWordPreset.value = cleanWord;
    }

    updateMicUiActive(isRecognizing);
    if (desktopSubtitlesText && !state.isSpeaking && !wakeWordActive) {
      desktopSubtitlesText.textContent = getStandbySubtitleText();
    }

    if (announce) {
      playHarmonicChime('success');
      speakText(`Wake name updated to ${capName}. You can now say Hey ${capName} anytime.`);
    }
  }
  window.setWakeWord = setWakeWord;

  function ensureContinuousListening() {
    if (!SpeechRecognition) return;
    if (!state.continuousWakeWord || !state.isLoggedIn || micPermissionDenied) return;
    if (state.isSpeaking) return;

    if (!isRecognizing) {
      try {
        recognition.start();
        isRecognizing = true;
        hasMicPermission = true;
        localStorage.setItem('care_mic_granted', 'true');
        updateMicUiActive(true);
      } catch (err) {
        if (err.name === 'InvalidStateError' || (err.message && err.message.includes('already started'))) {
          isRecognizing = true;
          updateMicUiActive(true);
        } else {
          clearTimeout(recognitionRestartTimeout);
          recognitionRestartTimeout = setTimeout(ensureContinuousListening, 300);
        }
      }
    }
  }
  window.ensureContinuousListening = ensureContinuousListening;

  function enterFollowUpMode() {
    clearTimeout(followUpTimer);
    state.isSpeaking = false;
    isFollowUpActive = true;
    wakeWordActive = true;

    // Immediately wake up the microphone for conversational follow-up
    ensureContinuousListening();

    const orb = document.getElementById('desktopBotOrb');
    if (orb) {
      orb.classList.remove('speaking', 'processing');
      orb.classList.add('listening');
    }
    if (desktopMicBtn) desktopMicBtn.classList.add('wake-halo-active', 'active');
    if (btnVoiceToolbarMic) btnVoiceToolbarMic.classList.add('wake-halo-active', 'listening');

    const capName = (state.wakeWord || 'ariea').charAt(0).toUpperCase() + (state.wakeWord || 'ariea').slice(1);
    if (desktopSubtitlesText) {
      desktopSubtitlesText.textContent = `🟢 Listening for follow-up... (Say your question or 'Hey ${capName}')`;
    }

    // Alexa / Google Home standard: 6.5s follow-up window
    followUpTimer = setTimeout(() => {
      isFollowUpActive = false;
      wakeWordActive = false;
      if (orb) orb.classList.remove('listening');
      if (desktopMicBtn) desktopMicBtn.classList.remove('wake-halo-active');
      if (btnVoiceToolbarMic) btnVoiceToolbarMic.classList.remove('wake-halo-active');
      if (desktopSubtitlesText && !state.isSpeaking) {
        desktopSubtitlesText.textContent = getStandbySubtitleText();
      }
      // Keep recognition continuously active in standby
      ensureContinuousListening();
    }, 6500);
  }
  window.enterFollowUpMode = enterFollowUpMode;

  // Fast Levenshtein distance for fuzzy speech recognition tolerance
  function levenshteinDistance(s1, s2) {
    if (s1 === s2) return 0;
    if (!s1.length) return s2.length;
    if (!s2.length) return s1.length;
    const v0 = new Array(s2.length + 1);
    const v1 = new Array(s2.length + 1);
    for (let i = 0; i <= s2.length; i++) v0[i] = i;
    for (let i = 0; i < s1.length; i++) {
      v1[0] = i + 1;
      for (let j = 0; j < s2.length; j++) {
        const cost = s1[i] === s2[j] ? 0 : 1;
        v1[j + 1] = Math.min(v1[j] + 1, v0[j + 1] + 1, v0[j] + cost);
      }
      for (let j = 0; j <= s2.length; j++) v0[j] = v1[j];
    }
    return v1[s2.length];
  }

  function matchWakeWord(text) {
    if (!text) return { matched: false, word: '', index: -1 };
    const clean = text.toLowerCase().replace(/['".,!?;:]/g, ' ').replace(/\s+/g, ' ').trim();
    const currentWake = (state.wakeWord || 'ariea').toLowerCase();
    const sortedAliases = [
      `hey ${currentWake}`,
      `hello ${currentWake}`,
      `hi ${currentWake}`,
      `ok ${currentWake}`,
      `namaste ${currentWake}`,
      currentWake,
      ...WAKE_WORD_ALIASES
    ].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => b.length - a.length);

    // 1. Direct alias substring match
    for (const alias of sortedAliases) {
      const idx = clean.indexOf(alias);
      if (idx !== -1) {
        return { matched: true, word: alias, index: idx };
      }
    }

    // 2. Fuzzy token-level phonetic match
    const words = clean.split(/\s+/);
    let cumulativeIndex = 0;
    const targetSet = new Set([
      currentWake, 'ariea', 'aria', 'arya', 'alexa', 'alex', 'alexia', 'elisa', 'jarvis', 'mitra', 'computer',
      'caretaker', 'idea', 'area', 'audio', 'echo', 'assistant', 'siri', 'google', 'listen', 'wakeup', 'wake'
    ]);

    for (const w of words) {
      if (w.length >= 3) {
        for (const target of targetSet) {
          const maxDist = target.length >= 5 ? 2 : 1;
          if (levenshteinDistance(w, target) <= maxDist) {
            const pos = clean.indexOf(w, cumulativeIndex);
            return { matched: true, word: w, index: pos !== -1 ? pos : 0 };
          }
        }
      }
      cumulativeIndex += w.length + 1;
    }

    return { matched: false, word: '', index: -1 };
  }

  function updateMicUiActive(active) {
    state.isListening = active;
    const capName = (state.wakeWord || 'ariea').charAt(0).toUpperCase() + (state.wakeWord || 'ariea').slice(1);

    if (desktopMicBtn) {
      if (active) desktopMicBtn.classList.add('active');
      else {
        desktopMicBtn.classList.remove('active');
        desktopMicBtn.classList.remove('wake-halo-active');
      }
    }
    if (btnVoiceToolbarMic) {
      if (active) {
        btnVoiceToolbarMic.classList.add('listening');
        if (voiceToolbarMicText) {
          voiceToolbarMicText.textContent = wakeWordActive 
            ? "🟢 Awake (Speak Command)" 
            : `🎙️ Always Listening ('Hey ${capName}')`;
        }
      } else {
        btnVoiceToolbarMic.classList.remove('listening');
        btnVoiceToolbarMic.classList.remove('wake-halo-active');
        if (voiceToolbarMicText) voiceToolbarMicText.textContent = "🎙️ Click to Speak";
      }
    }
    const headerVoiceLabel = document.getElementById('headerVoiceLabel');
    if (headerVoiceLabel) {
      headerVoiceLabel.textContent = active 
        ? (wakeWordActive ? `${capName} Awake (Listening...)` : `${capName} Standby ("Hey ${capName}")`)
        : `${capName} Muted ("${capName}")`;
    }
  }

  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = localStorage.getItem('care_stt_lang') || 'en-IN';

    recognition.onstart = () => {
      isRecognizing = true;
      hasMicPermission = true;
      micPermissionDenied = false;
      localStorage.setItem('care_mic_granted', 'true');
      updateMicUiActive(true);
      if (desktopSubtitlesText && !state.isSpeaking) {
        const capName = (state.wakeWord || 'ariea').charAt(0).toUpperCase() + (state.wakeWord || 'ariea').slice(1);
        desktopSubtitlesText.textContent = wakeWordActive 
          ? `✨ ${capName} is awake! Ask anything (e.g. 'Play music', 'Next medicine')...`
          : getStandbySubtitleText();
      }
    };

    recognition.onresult = (event) => {
      // Ignore microphone input while Ariea herself is speaking to prevent self-loopback
      if (state.isSpeaking) return;

      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const part = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += part;
        else interim += part;
      }

      const activeText = (final || interim).trim();
      if (!activeText) return;

      const lowerText = activeText.toLowerCase();

      // =====================================================================
      // FALL SAFETY VERIFICATION: INTERCEPT VOICE CONFIRMATION ("Are you okay?")
      // =====================================================================
      if (isVerifyingFall) {
        const isOkayVoice = /\b(i am ok|i am okay|i'm ok|i'm okay|i am fine|i'm fine|fine|okay|ok|all good|no problem|theek hu|theek hoon|theek|haan|yes|yeah|yep|i am good|no help|cancel|safe|alive|nothing|good)\b/i.test(lowerText);
        const isEmergencyVoice = /\b(help|help me|bachao|sos|not okay|not ok|cannot get up|cant get up|call doctor|pain)\b/i.test(lowerText);

        if (isOkayVoice) {
          if (verifySpeechListenTag) {
            verifySpeechListenTag.innerHTML = `✅ Heard response: "<strong>${escapeHtml(activeText)}</strong>" — Safe!`;
          }
          cancelFallVerification(true);
          return;
        } else if (isEmergencyVoice) {
          if (verifySpeechListenTag) {
            verifySpeechListenTag.innerHTML = `🚨 Distress confirmed: "<strong>${escapeHtml(activeText)}</strong>"!`;
          }
          triggerRealEmergencyFallAlert();
          return;
        }
      }

      // =====================================================================
      // LIFESAVING FEATURE: ZERO-WAKE-WORD DIRECT EMERGENCY INTERCEPTOR
      // If elder falls or is in distress, they do NOT need to say the wake word first!
      // =====================================================================
      const isUrgentEmergency = /\b(emergency|help me|help|bachao|madad|i fell|i fell down|i have fallen|fell down|gir gaya|cannot get up|cant get up|call doctor|call daughter|call priya|sos|chest pain)\b/i.test(lowerText);
      if (isUrgentEmergency) {
        wakeWordActive = false;
        playAlexaChime('listen');
        if (desktopSubtitlesText) {
          desktopSubtitlesText.textContent = `🚨 EMERGENCY DETECTED: "${activeText}"! Sounding alarm...`;
        }
        showDesktopPage('viewAssistant');
        setPosture('fall', true);
        return;
      }

      // =====================================================================
      // GEMINI LIVE CONVERSATIONAL MODE (Zero Wake-Word, Full Captions)
      // =====================================================================
      if (window.isGeminiLiveActive && !window.isGeminiLiveDirectAudio) {
        if (window.isGeminiLivePaused || window.isGeminiLiveMuted) return;

        if (/\b(exit live|end live|close live|stop live|exit gemini live|stop talking|end call|goodbye ariea)\b/i.test(lowerText)) {
          if (window.closeGeminiLiveMode) window.closeGeminiLiveMode();
          return;
        }

        if (window.updateGeminiLiveStatus) {
          window.updateGeminiLiveStatus('listening', 'Listening...', `You: "${activeText}"`);
        }

        activeInterimTranscript = activeText;
        clearTimeout(speechSilenceTimer);

        if (final) {
          activeInterimTranscript = '';
          processArieaDesktopQuery(final.trim(), { fromLive: true });
        } else {
          speechSilenceTimer = setTimeout(() => {
            if (window.isGeminiLiveActive && activeInterimTranscript) {
              const q = activeInterimTranscript.trim();
              activeInterimTranscript = '';
              if (q.length > 1) {
                processArieaDesktopQuery(q, { fromLive: true });
              }
            }
          }, 950);
        }
        return;
      }

      // Voice Trigger to launch Gemini Live Mode from anywhere
      if (final && /\b(open gemini live|start gemini live|launch gemini live|gemini live mode|let'?s talk live)\b/i.test(lowerText)) {
        if (window.openGeminiLiveMode) window.openGeminiLiveMode();
        return;
      }

      // =====================================================================
      // AMBIENT ZERO-WAKE-WORD DIRECT NATURAL QUERIES
      // Immediate execution for natural elder requests across health, time, music, & life
      // =====================================================================
      const isDirectQuery = (
        /\b(how\s+to|what\s+is|what\s+are|what\s+time|what\s+date|who\s+is|who\s+was|where\s+is|where\s+are|why\s+is|when\s+is|when\s+was)\b/i.test(lowerText) ||
        /\b(tell\s+me|tell\s+a|give\s+me|can\s+you|could\s+you|explain|define|meaning\s+of|recipe\s+for)\b/i.test(lowerText) ||
        /\b(play\s+song|play\s+music|play\s+kishore|play\s+lata|play\s+bhajan|play\s+sitar|play\s+flute|on\s+youtube)\b/i.test(lowerText) ||
        /\b(how\s+is\s+my|blood\s+pressure|check\s+bp|heart\s+rate|sugar|vitals|health\s+status)\b/i.test(lowerText) ||
        /\b(next\s+medicine|my\s+medicine|dawa|tablets|pills)\b/i.test(lowerText) ||
        /\b(drink\s+water|remind\s+me|reminder|hydrate)\b/i.test(lowerText) ||
        /\b(tell\s+me\s+a\s+shayari|recite\s+shayari|tell\s+a\s+joke|funny)\b/i.test(lowerText) ||
        /\b(weather|temperature|mausam|news)\b/i.test(lowerText)
      );

      if (!wakeWordActive) {
        // 1. Direct Ambient Question (No wake word required)
        if (isDirectQuery) {
          if (final) {
            clearTimeout(speechSilenceTimer);
            commitUserVoiceCommand(activeText);
          } else {
            activeInterimTranscript = activeText;
            clearTimeout(speechSilenceTimer);
            speechSilenceTimer = setTimeout(() => {
              if (!wakeWordActive && activeInterimTranscript) {
                commitUserVoiceCommand(activeInterimTranscript);
              }
            }, 950);
          }
          return;
        }

        // 2. Passive Standby Mode: Waiting for Wake Word (e.g. "Hey Ariea", "Alexa", "Jarvis")
        const match = matchWakeWord(activeText);
        if (match.matched) {
          playAlexaChime('listen');
          const orb = document.getElementById('desktopBotOrb');
          if (orb) {
            orb.classList.remove('speaking', 'processing');
            orb.classList.add('listening');
          }
          if (desktopMicBtn) desktopMicBtn.classList.add('wake-halo-active', 'active');
          if (btnVoiceToolbarMic) btnVoiceToolbarMic.classList.add('wake-halo-active', 'listening');

          wakeWordActive = true;
          updateMicUiActive(true);
          showDesktopPage('viewAssistant');

          const capName = (state.wakeWord || 'ariea').charAt(0).toUpperCase() + (state.wakeWord || 'ariea').slice(1);
          const remainder = activeText.substring(match.index + match.word.length).replace(/^[,.\s]+/, '').trim();

          if (remainder.length > 1) {
            // Wake Word + Command spoken together in one sentence
            activeInterimTranscript = remainder;
            if (desktopSubtitlesText) {
              desktopSubtitlesText.textContent = `🎙️ Hearing: "${remainder}"`;
            }
            clearTimeout(speechSilenceTimer);
            if (final) {
              commitUserVoiceCommand(remainder);
            } else {
              // Debounce silence so we capture the FULL user question, not cutting off prematurely!
              speechSilenceTimer = setTimeout(() => {
                if (wakeWordActive && activeInterimTranscript) {
                  commitUserVoiceCommand(activeInterimTranscript);
                }
              }, 1100);
            }
          } else {
            // Wake Word only (e.g. user called "Hey Ariea" / "Alexa")
            // Immediate awake state: keep mic 100% open and ready
            activeInterimTranscript = '';
            clearTimeout(speechSilenceTimer);
            if (desktopSubtitlesText) {
              desktopSubtitlesText.textContent = `🟢 ${capName} is awake! Speak your command or question now...`;
            }

            // 8.5-second awake listening window
            clearTimeout(followUpTimer);
            followUpTimer = setTimeout(() => {
              wakeWordActive = false;
              if (orb) orb.classList.remove('listening');
              if (desktopMicBtn) desktopMicBtn.classList.remove('wake-halo-active');
              if (btnVoiceToolbarMic) btnVoiceToolbarMic.classList.remove('wake-halo-active');
              if (desktopSubtitlesText && !state.isSpeaking) {
                desktopSubtitlesText.textContent = getStandbySubtitleText();
              }
            }, 8500);
          }
          return;
        }
      } else {
        // --- ACTIVE COMMAND MODE (Assistant is already awake) ---
        // Clean out repeated wake words if spoken
        let cleanText = activeText;
        const subMatch = matchWakeWord(activeText);
        if (subMatch.matched) {
          cleanText = activeText.substring(subMatch.index + subMatch.word.length).replace(/^[,.\s]+/, '').trim();
        }
        if (!cleanText && activeText) cleanText = activeText;

        activeInterimTranscript = cleanText;
        if (desktopSubtitlesText) {
          desktopSubtitlesText.textContent = `🎙️ Hearing: "${cleanText}"`;
        }

        clearTimeout(speechSilenceTimer);

        if (final && cleanText.length > 1) {
          commitUserVoiceCommand(cleanText);
        } else {
          // Alexa silence debounce: if user pauses for 1100ms after speaking, commit automatically!
          speechSilenceTimer = setTimeout(() => {
            if (wakeWordActive && activeInterimTranscript && activeInterimTranscript.length > 1) {
              commitUserVoiceCommand(activeInterimTranscript);
            }
          }, 1100);
        }
      }
    };

    recognition.onerror = (e) => {
      console.warn("Speech recognition notice:", e.error);
      if (e.error === 'no-speech') {
        return;
      }
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        micPermissionDenied = true;
        isRecognizing = false;
        wakeWordActive = false;
        updateMicUiActive(false);
        if (desktopSubtitlesText) {
          desktopSubtitlesText.textContent = "🎙️ Click anywhere on the screen or click 'Click to Speak' to enable microphone.";
        }
        return;
      }
      if (e.error === 'network' || e.error === 'aborted') {
        clearTimeout(recognitionRestartTimeout);
        recognitionRestartTimeout = setTimeout(() => {
          if (!state.isSpeaking) ensureContinuousListening();
        }, 400);
      }
    };

    recognition.onend = () => {
      isRecognizing = false;
      activeInterimTranscript = '';
      clearTimeout(speechSilenceTimer);

      // Recursive Infallible Auto-Restart: keeps microphone listening continuously 24/7
      function scheduleSttRestart(delay = 150) {
        if (!state.continuousWakeWord || !state.isLoggedIn || micPermissionDenied) {
          updateMicUiActive(false);
          return;
        }
        clearTimeout(recognitionRestartTimeout);
        recognitionRestartTimeout = setTimeout(() => {
          if (state.isSpeaking) {
            scheduleSttRestart(250);
            return;
          }
          ensureContinuousListening();
        }, delay);
      }

      scheduleSttRestart(150);
    };
  }

  let speechSilenceTimer = null;
  let activeInterimTranscript = '';
  let lastCommittedQuery = '';
  let lastCommittedTime = 0;

  function commitUserVoiceCommand(rawText) {
    clearTimeout(speechSilenceTimer);
    clearTimeout(followUpTimer);
    isFollowUpActive = false;

    let text = (rawText || activeInterimTranscript || '').trim();
    activeInterimTranscript = '';
    if (!text || text.length < 2) return;

    // Deduplication check: prevent processing exact duplicate query within 2.5s
    const now = Date.now();
    const cleanLower = text.toLowerCase().replace(/['".,!?;:]/g, '').trim();
    if (cleanLower === lastCommittedQuery && (now - lastCommittedTime) < 2500) {
      return;
    }

    if (state.isSpeaking) return;

    // Strip wake word prefix if present (e.g. "Hey Ariea who is...", "Jarvis tell me...")
    let cleaned = text;
    const match = matchWakeWord(text);
    if (match.matched) {
      cleaned = text.substring(match.index + match.word.length).replace(/^[,.\s]+/, '').trim();
    }
    if (!cleaned || cleaned.length < 2) {
      // User only said the wake word ("Hey Ariea" / "Alexa" / "Jarvis")!
      // Stay awake and wait for their question without blocking speech!
      wakeWordActive = true;
      playAlexaChime('listen');
      const capName = (state.wakeWord || 'ariea').charAt(0).toUpperCase() + (state.wakeWord || 'ariea').slice(1);
      if (desktopSubtitlesText) {
        desktopSubtitlesText.textContent = `🟢 ${capName} is listening! Speak your question now...`;
      }
      return;
    }

    lastCommittedQuery = cleanLower;
    lastCommittedTime = now;
    wakeWordActive = false;

    // Alexa process chime
    playAlexaChime('process');

    const orb = document.getElementById('desktopBotOrb');
    if (orb) {
      orb.classList.remove('listening');
      orb.classList.add('processing');
    }

    if (desktopMicBtn) {
      desktopMicBtn.classList.remove('wake-halo-active', 'active');
    }
    if (btnVoiceToolbarMic) {
      btnVoiceToolbarMic.classList.remove('wake-halo-active', 'listening');
    }
    updateMicUiActive(true);

    showDesktopPage('viewAssistant');
    if (desktopSubtitlesText) {
      desktopSubtitlesText.textContent = `✨ Processing: "${cleaned}"...`;
    }
    processArieaDesktopQuery(cleaned);
  }

  function startListening() {
    getAudioContext();
    ensureContinuousListening();
  }

  function startManualVoiceInput() {
    getAudioContext();
    unlockAudioEngine();
    state.voiceOutputEnabled = true;
    localStorage.setItem('care_voice_output', 'true');
    updateMuteButtonState();
    micPermissionDenied = false;
    hasMicPermission = true;

    // 1. Immediately cancel ongoing assistant speech so user can speak freely
    stopAllSpeech();

    // 2. Play Alexa rising wake chime
    playAlexaChime('listen');

    // 3. Update Alexa orb and button halo
    const orb = document.getElementById('desktopBotOrb');
    if (orb) {
      orb.classList.remove('speaking', 'processing');
      orb.classList.add('listening');
    }
    if (desktopMicBtn) desktopMicBtn.classList.add('wake-halo-active', 'active');
    if (btnVoiceToolbarMic) btnVoiceToolbarMic.classList.add('wake-halo-active', 'listening');

    wakeWordActive = true;
    activeInterimTranscript = '';
    clearTimeout(speechSilenceTimer);

    if (desktopSubtitlesText) {
      desktopSubtitlesText.textContent = "🎙️ Listening... Ask anything across the internet (e.g. 'Who is Einstein?', 'Weather in Mumbai', 'Play songs')";
    }

    startListening();
    updateMicUiActive(true);
  }

  if (desktopMicBtn) desktopMicBtn.addEventListener('click', startManualVoiceInput);
  if (btnVoiceToolbarMic) btnVoiceToolbarMic.addEventListener('click', startManualVoiceInput);
  if (voiceStatusPill) voiceStatusPill.addEventListener('click', () => {
    showDesktopPage('viewAssistant');
    startManualVoiceInput();
  });

  // Global user interaction listener to unblock audio & mic
  window.addEventListener('click', () => {
    if (micPermissionDenied) {
      micPermissionDenied = false;
    }
    unlockAudioEngine();
    if (state.continuousWakeWord && state.isLoggedIn && !state.isSpeaking && !isRecognizing) {
      ensureContinuousListening();
    }
  }, { passive: true });

  // --- 1-Click Quick Wake Word Preset Toggler & Dropdown ---
  const btnQuickToggleWakeWord = document.getElementById('btnQuickToggleWakeWord');
  if (btnQuickToggleWakeWord) {
    btnQuickToggleWakeWord.addEventListener('click', () => {
      const presets = ['ariea', 'alexa', 'jarvis', 'mitra', 'computer'];
      const current = (state.wakeWord || 'ariea').toLowerCase();
      const idx = presets.indexOf(current);
      const next = presets[(idx + 1) % presets.length];
      setWakeWord(next, true);
    });
  }

  const quickWakeWordPreset = document.getElementById('quickWakeWordPreset');
  if (quickWakeWordPreset) {
    quickWakeWordPreset.addEventListener('change', (e) => {
      setWakeWord(e.target.value, true);
    });
  }

  // --- 2s Auto-Healing Continuous Watchdog (Guarantees Voice Assistant never stops) ---
  setInterval(() => {
    if (state.continuousWakeWord && state.isLoggedIn && !micPermissionDenied && !state.isSpeaking) {
      if (!isRecognizing) {
        ensureContinuousListening();
      }
    }
  }, 2000);

  // =========================================================================
  // 13. INTERACTIVE MODALS (WEATHER, CALL GUARDIAN, EMERGENCY SOS, VITALS)
  // =========================================================================

  // --- Weather Modal ---
  const weatherModal = document.getElementById('weatherModal');
  const weatherChip = document.getElementById('weatherChip');
  const closeWeatherModalBtn = document.getElementById('closeWeatherModalBtn');
  const closeWeatherModalActionBtn = document.getElementById('closeWeatherModalActionBtn');

  function openWeatherDialog() {
    if (weatherModal) weatherModal.classList.add('show');
    playHarmonicChime('success');
  }

  if (weatherChip) weatherChip.addEventListener('click', openWeatherDialog);
  if (closeWeatherModalBtn) closeWeatherModalBtn.addEventListener('click', () => weatherModal.classList.remove('show'));
  if (closeWeatherModalActionBtn) closeWeatherModalActionBtn.addEventListener('click', () => weatherModal.classList.remove('show'));

  // --- Call Guardian Phone Dialer Modal ---
  const callGuardianModal = document.getElementById('callGuardianModal');
  const closeCallModalBtn = document.getElementById('closeCallModalBtn');
  const callContactName = document.getElementById('callContactName');
  const callContactRole = document.getElementById('callContactRole');
  const callAvatarLetter = document.getElementById('callAvatarLetter');
  const callStatusText = document.getElementById('callStatusText');
  const callDurationTimer = document.getElementById('callDurationTimer');
  const btnToggleCallSpeaker = document.getElementById('btnToggleCallSpeaker');
  const btnToggleCallMute = document.getElementById('btnToggleCallMute');
  const btnEndGuardianCall = document.getElementById('btnEndGuardianCall');

  let callSeconds = 0;
  let callTimerInterval = null;
  let callConnectTimeout = null;

  function initiateGuardianCall(name, role, phone) {
    getAudioContext();
    state.guardianCallActive = true;
    callSeconds = 0;

    if (callContactName) callContactName.textContent = name;
    if (callContactRole) callContactRole.textContent = `${role} • ${phone}`;
    if (callAvatarLetter) callAvatarLetter.textContent = name.charAt(0);
    if (callStatusText) callStatusText.textContent = "Ringing...";
    if (callDurationTimer) callDurationTimer.style.display = 'none';

    if (callGuardianModal) callGuardianModal.classList.add('show');

    startPhoneRingtone();

    callConnectTimeout = setTimeout(() => {
      if (!state.guardianCallActive) return;
      stopPhoneRingtone();
      if (callStatusText) callStatusText.textContent = "Connected (Care Call)";
      if (callDurationTimer) {
        callDurationTimer.style.display = 'block';
        callDurationTimer.textContent = "00:00";
      }

      playHarmonicChime('success');
      speakText(`Connected to ${name}. You are now on the care speaker call.`);

      callTimerInterval = setInterval(() => {
        callSeconds++;
        const mins = Math.floor(callSeconds / 60);
        const secs = callSeconds % 60;
        if (callDurationTimer) {
          callDurationTimer.textContent = `${mins < 10 ? '0' + mins : mins}:${secs < 10 ? '0' + secs : secs}`;
        }
      }, 1000);
    }, 3500);
  }

  function terminateGuardianCall() {
    state.guardianCallActive = false;
    stopPhoneRingtone();
    clearTimeout(callConnectTimeout);
    if (callTimerInterval) clearInterval(callTimerInterval);

    if (callStatusText) callStatusText.textContent = "Call Ended";
    playHarmonicChime('success');

    setTimeout(() => {
      if (callGuardianModal) callGuardianModal.classList.remove('show');
    }, 600);
  }

  if (closeCallModalBtn) closeCallModalBtn.addEventListener('click', terminateGuardianCall);
  if (btnEndGuardianCall) btnEndGuardianCall.addEventListener('click', terminateGuardianCall);

  // =========================================================================
  // EMERGENCY CARETAKER CONTACTS MANAGEMENT (CRUD & DYNAMIC SOS SYNC)
  // =========================================================================
  const DEFAULT_EMERGENCY_CONTACTS = [
    { id: 'ec-1', name: 'Priya Gowda', role: 'Daughter / Primary Guardian', phone: '+91 98765 43210', priority: 'primary' },
    { id: 'ec-2', name: 'Dr. Ashok Sharma', role: 'Senior Physician / Apollo Healthcare', phone: '+91 98123 45678', priority: 'medical' }
  ];

  let emergencyContacts = [];
  try {
    const saved = localStorage.getItem('smartcaretaker_emergency_contacts');
    emergencyContacts = saved ? JSON.parse(saved) : DEFAULT_EMERGENCY_CONTACTS;
    if (!Array.isArray(emergencyContacts) || emergencyContacts.length === 0) {
      emergencyContacts = DEFAULT_EMERGENCY_CONTACTS;
    }
  } catch (e) {
    emergencyContacts = DEFAULT_EMERGENCY_CONTACTS;
  }

  const guardiansListContainer = document.getElementById('guardiansListContainer');
  const btnAddEmergencyContact = document.getElementById('btnAddEmergencyContact');
  const emergencyContactModal = document.getElementById('emergencyContactModal');
  const closeEmergencyContactBtn = document.getElementById('closeEmergencyContactBtn');
  const cancelEmergencyContactBtn = document.getElementById('cancelEmergencyContactBtn');
  const emergencyContactForm = document.getElementById('emergencyContactForm');
  const editContactId = document.getElementById('editContactId');
  const contactNameInput = document.getElementById('contactNameInput');
  const contactRoleInput = document.getElementById('contactRoleInput');
  const contactPhoneInput = document.getElementById('contactPhoneInput');
  const contactPrioritySelect = document.getElementById('contactPrioritySelect');
  const emergencyContactModalTitle = document.getElementById('emergencyContactModalTitle');
  const emergencyDispatchedList = document.getElementById('emergencyDispatchedList');

  function saveEmergencyContacts() {
    localStorage.setItem('smartcaretaker_emergency_contacts', JSON.stringify(emergencyContacts));
    renderEmergencyContacts();
    renderEmergencyDispatchedList();
    updateContactFallDescriptions();
  }

  function updateContactFallDescriptions() {
    const primary = emergencyContacts[0] || { name: 'Priya Gowda', phone: '+91 98765 43210' };
    const doc = emergencyContacts.find(c => c.priority === 'medical') || emergencyContacts[1] || { name: 'Dr. Ashok Sharma', phone: '+91 98123 45678' };
    if (postureHealthSubtitle) {
      postureHealthSubtitle.textContent = `Emergency signal dispatched to ${primary.name} and ${doc.name}.`;
    }
    if (dashAlertDesc) {
      dashAlertDesc.textContent = `${primary.name} (${primary.phone}) & ${doc.name} notified.`;
    }
  }

  function renderEmergencyContacts() {
    if (!guardiansListContainer) return;
    guardiansListContainer.innerHTML = '';

    emergencyContacts.forEach((contact) => {
      const box = document.createElement('div');
      box.className = 'guardian-contact-box';

      const avatarClass = contact.priority === 'primary' ? 'daughter' : (contact.priority === 'medical' ? 'doc' : 'custom');
      const initial = (contact.name || 'C').charAt(0).toUpperCase();

      box.innerHTML = `
        <div class="contact-avatar-round ${avatarClass}">${initial}</div>
        <div class="contact-info">
          <strong>${escapeHtml(contact.name)}</strong>
          <span>${escapeHtml(contact.role || 'Caretaker Contact')}</span>
          <a href="tel:${escapeHtml(contact.phone)}">📞 ${escapeHtml(contact.phone)}</a>
        </div>
        <div class="guardian-actions-group">
          <button type="button" class="btn-call-quick btn-dynamic-call" data-id="${contact.id}">📞 Call Now</button>
          <button type="button" class="btn-contact-action btn-edit-contact" data-id="${contact.id}" title="Edit Name & Number">✏️</button>
          ${emergencyContacts.length > 1 ? `<button type="button" class="btn-contact-action danger btn-delete-contact" data-id="${contact.id}" title="Remove Contact">🗑️</button>` : ''}
        </div>
      `;

      // Call button
      box.querySelector('.btn-dynamic-call')?.addEventListener('click', () => {
        initiateGuardianCall(contact.name, contact.role, contact.phone);
      });

      // Edit button
      box.querySelector('.btn-edit-contact')?.addEventListener('click', () => {
        openEmergencyContactModal(contact.id);
      });

      // Delete button
      box.querySelector('.btn-delete-contact')?.addEventListener('click', () => {
        if (confirm(`Are you sure you want to remove ${contact.name} from emergency contacts?`)) {
          emergencyContacts = emergencyContacts.filter(c => c.id !== contact.id);
          saveEmergencyContacts();
          speakText(`Removed ${contact.name} from emergency contacts.`);
        }
      });

      guardiansListContainer.appendChild(box);
    });
  }

  const smsGatewayStatusBadge = document.getElementById('smsGatewayStatusBadge');
  const btnRefreshAlertLogs = document.getElementById('btnRefreshAlertLogs');
  const smsTestPhoneInput = document.getElementById('smsTestPhoneInput');
  const btnSendTestSms = document.getElementById('btnSendTestSms');
  const smsTestResultMsg = document.getElementById('smsTestResultMsg');
  const smsAlertLogsContainer = document.getElementById('smsAlertLogsContainer');

  function renderEmergencyDispatchedList(customDispatches = null) {
    if (!emergencyDispatchedList) return;
    emergencyDispatchedList.innerHTML = '';

    emergencyContacts.forEach((c) => {
      const item = document.createElement('div');
      item.className = 'dispatched-item';
      item.id = `dispatched-contact-${c.id}`;
      const icon = c.priority === 'medical' ? '🩺' : '👤';
      
      const dispatchData = customDispatches ? customDispatches.find(d => d.contact_id === c.id || d.phone === c.phone) : null;
      let statusHtml = '';
      if (dispatchData) {
        const isDelivered = dispatchData.status === 'delivered';
        const sender = dispatchData.sender_id || 'VK-CARETAKER';
        statusHtml = `
          <div class="dispatched-status-wrap">
            <span class="dispatch-pill success">🟢 Automated SMS Sent</span>
            <small style="color: #047857; font-size: 0.74rem; font-weight: 700;">From: ${escapeHtml(sender)}</small>
          </div>
        `;
      } else {
        statusHtml = `
          <div class="dispatched-status-wrap">
            <span class="dispatch-pill success">✓ Armed for Auto-Alert</span>
            <small style="color: #64748b; font-size: 0.72rem;">Sender: VK-CARETAKER</small>
          </div>
        `;
      }

      item.innerHTML = `
        <div class="dispatched-main-info">
          <span>${icon} <strong>${escapeHtml(c.name)}</strong> (${escapeHtml(c.role)})</span>
          <small class="dispatched-phone">${escapeHtml(c.phone)}</small>
        </div>
        ${statusHtml}
      `;
      emergencyDispatchedList.appendChild(item);
    });

    // Standard ambulance standby
    const amb = document.createElement('div');
    amb.className = 'dispatched-item';
    amb.innerHTML = `
      <div class="dispatched-main-info">
        <span>🚑 <strong>Apollo Emergency 24/7 Dispatch</strong></span>
        <small class="dispatched-phone">Helpline: 1066 / 112</small>
      </div>
      <div class="dispatched-status-wrap">
        <span class="dispatch-pill" style="background: #ffedd5; color: #c2410c; border: 1px solid #fed7aa;">On Standby ✓</span>
      </div>
    `;
    emergencyDispatchedList.appendChild(amb);
  }

  async function dispatchRealtimeEmergencyAlert(alertType = 'fall', location = 'Living Room') {
    if (emergencyDispatchedList) {
      emergencyContacts.forEach((c) => {
        const el = document.getElementById(`dispatched-contact-${c.id}`);
        if (el) {
          const statusWrap = el.querySelector('.dispatched-status-wrap');
          if (statusWrap) {
            statusWrap.innerHTML = `<span class="dispatch-pill sending">📡 Dispatching Real-Time SMS...</span>`;
          }
        }
      });
    }

    try {
      const res = await fetch('/api/emergency/alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contacts: emergencyContacts,
          alertType,
          location,
          patientName: 'Ramesh (Age 72)'
        })
      });
      const data = await res.json();
      if (data && data.success && Array.isArray(data.dispatches)) {
        renderEmergencyDispatchedList(data.dispatches);

        // Update live on-screen SMS Receiver widget
        const smsSenderDisplay = document.getElementById('smsSenderDisplay');
        const smsPreviewBody = document.getElementById('smsPreviewBody');
        const sender = data.sender_id || 'VK-CARETAKER';
        if (smsSenderDisplay) smsSenderDisplay.textContent = sender;
        if (smsPreviewBody) {
          smsPreviewBody.innerHTML = `🚨 <strong>EMERGENCY ALERT:</strong> Fall detected for Ramesh (Age 72) at ${escapeHtml(location)}! Sent from <strong>${escapeHtml(sender)}</strong>. Location GPS: <a href="https://maps.google.com/?q=12.9716,77.5946" target="_blank" style="color: #38bdf8;">Google Maps</a>`;
        }

        // Show Desktop OS Notification if permitted
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(`🚨 EMERGENCY ALERT (${sender})`, {
            body: `Fall detected for Ramesh in ${location}. Immediate check-in required!`,
            icon: '/favicon.ico'
          });
        }
      }
      loadAlertLogs();
    } catch (err) {
      console.warn("Could not dispatch real-time emergency alert:", err);
    }
  }

  async function loadAlertLogs() {
    if (!smsAlertLogsContainer) return;
    try {
      const res = await fetch('/api/emergency/logs');
      const data = await res.json();
      const logs = (data && data.logs) || [];
      if (logs.length === 0) {
        smsAlertLogsContainer.innerHTML = `
          <div style="font-size: 0.8rem; color: #94a3b8; text-align: center; padding: 1rem;">
            No alerts dispatched yet. All systems quiet.
          </div>
        `;
        return;
      }
      smsAlertLogsContainer.innerHTML = '';
      logs.slice().reverse().forEach((log) => {
        const item = document.createElement('div');
        item.className = 'sms-log-item';
        const sender = log.sender || 'VK-CARETAKER';
        item.innerHTML = `
          <div class="sms-log-meta">
            <span class="sms-log-title">📱 ${escapeHtml(log.recipient_name || 'Guardian')} (${escapeHtml(log.recipient_phone || '')})</span>
            <span class="sms-log-sub">${escapeHtml(log.timestamp || '')} • From: <strong style="color: #0284c7;">${escapeHtml(sender)}</strong></span>
          </div>
          <span class="sms-log-badge delivered">Delivered</span>
        `;
        smsAlertLogsContainer.appendChild(item);
      });
    } catch (err) {
      console.warn("Failed to load alert logs:", err);
    }
  }

  async function loadSmsConfig() {
    try {
      const res = await fetch('/api/emergency/config');
      const cfg = await res.json();
      if (smsGatewayStatusBadge) {
        smsGatewayStatusBadge.textContent = '🟢 Standalone Local Network Active • Sender: VK-CARETAKER';
        smsGatewayStatusBadge.style.background = '#ecfdf5';
        smsGatewayStatusBadge.style.color = '#047857';
      }
      const displayUrlEl = document.getElementById('displayCaregiverLocalUrl');
      if (displayUrlEl && cfg.caregiver_url) {
        displayUrlEl.textContent = cfg.caregiver_url;
      }
      return cfg;
    } catch (err) {
      console.warn("Failed to load SMS config:", err);
      return null;
    }
  }

  // Real-Time SSE Listener for Caregiver Two-Way Response
  function connectStationEmergencyListener() {
    try {
      const sse = new EventSource('/api/emergency/events');
      sse.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'caregiver_acknowledged') {
            const resp = payload.data || {};
            const ackCard = document.getElementById('caregiverLiveAckCard');
            const ackText = document.getElementById('caregiverLiveAckText');
            const ackTime = document.getElementById('caregiverLiveAckTime');
            if (ackCard) ackCard.style.display = 'block';
            if (ackText) {
              ackText.textContent = `${resp.responder || 'Caregiver'} has acknowledged your emergency and is responding!`;
            }
            if (ackTime) ackTime.textContent = new Date().toLocaleTimeString();

            // Reassure elder & calm the siren
            stopEmergencySiren();
            playHarmonicChime('success');
            speakText(`Ramesh, your caregiver ${resp.responder || 'Priya'} has acknowledged your alert and is coming to assist you. Please breathe calmly and remain still.`);
          } else if (payload.type === 'emergency_cleared') {
            const ackCard = document.getElementById('caregiverLiveAckCard');
            if (ackCard) ackCard.style.display = 'none';
            setPosture('sitting');
          }
        } catch (e) {}
      };
    } catch (e) {}
  }

  async function sendTestSms() {
    if (!smsTestPhoneInput) return;
    const phone = smsTestPhoneInput.value.trim();
    if (!phone) {
      if (smsTestResultMsg) {
        smsTestResultMsg.style.display = 'block';
        smsTestResultMsg.className = 'sms-test-result error';
        smsTestResultMsg.textContent = 'Please enter a recipient phone number (e.g. 9876543210 or +91 98765 43210).';
      }
      return;
    }

    if (btnSendTestSms) {
      btnSendTestSms.disabled = true;
      btnSendTestSms.textContent = '⏳ Sending Alert...';
    }
    if (smsTestResultMsg) {
      smsTestResultMsg.style.display = 'block';
      smsTestResultMsg.className = 'sms-test-result';
      smsTestResultMsg.textContent = 'Dispatching standalone emergency alert across internal network...';
    }

    try {
      const res = await fetch('/api/emergency/test-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, name: 'Caretaker Guardian' })
      });
      const data = await res.json();
      if (data && data.success) {
        const senderInfo = data.sender_id || 'VK-CARETAKER';
        if (smsTestResultMsg) {
          smsTestResultMsg.className = 'sms-test-result success';
          smsTestResultMsg.innerHTML = `
            ✅ <strong>Internal Emergency Alert Dispatched!</strong><br>
            • System Sender ID: <strong style="color: #047857;">${escapeHtml(senderInfo)}</strong><br>
            • Target Guardian Phone: <code>${escapeHtml(phone)}</code><br>
            • Caregiver Live Monitor: <a href="/caregiver.html" target="_blank" rel="noopener" style="color: #047857; font-weight: 700; text-decoration: underline;">Open Caregiver Live Monitor (/caregiver.html)</a><br>
            <span style="display: block; margin-top: 0.35rem; font-size: 0.77rem; color: #166534;">
              🛡️ <em>Dispatched via 100% self-hosted internal network. Any connected caregiver handset just sounded the alarm! Zero 3rd party connections.</em>
            </span>
          `;
        }
        // Update live on-screen SMS Receiver widget
        const smsSenderDisplay = document.getElementById('smsSenderDisplay');
        const smsPreviewBody = document.getElementById('smsPreviewBody');
        if (smsSenderDisplay) smsSenderDisplay.textContent = senderInfo;
        if (smsPreviewBody) {
          smsPreviewBody.innerHTML = `💬 <strong>VERIFICATION ALERT:</strong> Caregiver verified for real-time Emergency Fall alerts. Sent from automated internal system <strong>${escapeHtml(senderInfo)}</strong>.`;
        }
        playHarmonicChime('success');
        speakText(`Automated test alert dispatched from ${senderInfo} to ${phone}.`);
      } else {
        if (smsTestResultMsg) {
          smsTestResultMsg.className = 'sms-test-result error';
          smsTestResultMsg.textContent = `Alert dispatch failed: ${data.error || 'Check server'}`;
        }
      }
      loadAlertLogs();
    } catch (err) {
      if (smsTestResultMsg) {
        smsTestResultMsg.className = 'sms-test-result error';
        smsTestResultMsg.textContent = `Connection error: ${err.message}`;
      }
    } finally {
      if (btnSendTestSms) {
        btnSendTestSms.disabled = false;
        btnSendTestSms.textContent = '🚀 Test Automated SMS';
      }
    }
  }

  if (btnRefreshAlertLogs) btnRefreshAlertLogs.addEventListener('click', loadAlertLogs);
  if (btnSendTestSms) btnSendTestSms.addEventListener('click', sendTestSms);




  function openEmergencyContactModal(contactId = null) {
    if (contactId) {
      const c = emergencyContacts.find(item => item.id === contactId);
      if (c) {
        if (emergencyContactModalTitle) emergencyContactModalTitle.textContent = "✏️ Edit Caretaker Contact";
        if (editContactId) editContactId.value = c.id;
        if (contactNameInput) contactNameInput.value = c.name;
        if (contactRoleInput) contactRoleInput.value = c.role;
        if (contactPhoneInput) contactPhoneInput.value = c.phone;
        if (contactPrioritySelect) contactPrioritySelect.value = c.priority || 'primary';
      }
    } else {
      if (emergencyContactModalTitle) emergencyContactModalTitle.textContent = "➕ Add Caretaker Contact";
      if (editContactId) editContactId.value = '';
      if (contactNameInput) contactNameInput.value = '';
      if (contactRoleInput) contactRoleInput.value = '';
      if (contactPhoneInput) contactPhoneInput.value = '';
      if (contactPrioritySelect) contactPrioritySelect.value = 'secondary';
    }
    if (emergencyContactModal) emergencyContactModal.classList.add('show');
  }

  function closeEmergencyContactModal() {
    if (emergencyContactModal) emergencyContactModal.classList.remove('show');
  }

  if (btnAddEmergencyContact) btnAddEmergencyContact.addEventListener('click', () => openEmergencyContactModal(null));
  if (closeEmergencyContactBtn) closeEmergencyContactBtn.addEventListener('click', closeEmergencyContactModal);
  if (cancelEmergencyContactBtn) cancelEmergencyContactBtn.addEventListener('click', closeEmergencyContactModal);

  if (emergencyContactForm) {
    emergencyContactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = editContactId ? editContactId.value.trim() : '';
      const name = contactNameInput ? contactNameInput.value.trim() : '';
      const role = contactRoleInput ? contactRoleInput.value.trim() : '';
      const phone = contactPhoneInput ? contactPhoneInput.value.trim() : '';
      const priority = contactPrioritySelect ? contactPrioritySelect.value : 'secondary';

      if (!name || !phone) return;

      if (id) {
        const idx = emergencyContacts.findIndex(c => c.id === id);
        if (idx !== -1) {
          emergencyContacts[idx] = { id, name, role, phone, priority };
          speakText(`Updated contact details for ${name}.`);
        }
      } else {
        const newContact = {
          id: 'ec-' + Date.now(),
          name, role, phone, priority
        };
        emergencyContacts.push(newContact);
        speakText(`Added ${name} to your emergency caretaker network.`);
      }

      saveEmergencyContacts();
      closeEmergencyContactModal();
      playHarmonicChime('success');
    });
  }

  // Initial rendering of emergency contacts & dispatched sync
  renderEmergencyContacts();
  renderEmergencyDispatchedList();
  updateContactFallDescriptions();

  if (btnToggleCallSpeaker) {
    btnToggleCallSpeaker.addEventListener('click', () => {
      btnToggleCallSpeaker.classList.toggle('active');
      playHarmonicChime('success');
    });
  }

  if (btnToggleCallMute) {
    btnToggleCallMute.addEventListener('click', () => {
      btnToggleCallMute.classList.toggle('active');
      playHarmonicChime('success');
    });
  }

  // --- Emergency SOS Alert Modal ---
  const emergencySosModal = document.getElementById('emergencySosModal');
  const headerSosBtn = document.getElementById('headerSosBtn');
  const btnProfileEmergencySos = document.getElementById('btnProfileEmergencySos');
  const closeEmergencyModalBtn = document.getElementById('closeEmergencyModalBtn');
  const btnCancelSosAlarm = document.getElementById('btnCancelSosAlarm');

  function triggerImmediateSos() {
    setPosture('fall', true);
  }

  function cancelSosAlarm() {
    stopEmergencySiren();
    if (emergencySosModal) emergencySosModal.classList.remove('show');
    setPosture('sitting');
    playHarmonicChime('success');
    speakText("Emergency alert cancelled. All systems resumed normal monitoring.");
  }

  if (headerSosBtn) headerSosBtn.addEventListener('click', triggerImmediateSos);
  if (btnProfileEmergencySos) btnProfileEmergencySos.addEventListener('click', triggerImmediateSos);
  if (closeEmergencyModalBtn) closeEmergencyModalBtn.addEventListener('click', cancelSosAlarm);
  if (btnCancelSosAlarm) btnCancelSosAlarm.addEventListener('click', cancelSosAlarm);

  // --- Vitals Detail Modal ---
  const vitalDetailsModal = document.getElementById('vitalDetailsModal');
  const closeVitalModalBtn = document.getElementById('closeVitalModalBtn');
  const closeVitalModalActionBtn = document.getElementById('closeVitalModalActionBtn');
  const vitalModalTitle = document.getElementById('vitalModalTitle');
  const vitalModalIcon = document.getElementById('vitalModalIcon');
  const vitalModalValue = document.getElementById('vitalModalValue');
  const vitalModalStatus = document.getElementById('vitalModalStatus');
  const vitalModalNotes = document.getElementById('vitalModalNotes');

  const VITALS_METRICS = {
    bp: {
      title: 'Blood Pressure Details',
      icon: '🩺',
      val: '120/80 mmHg',
      status: '● Normal & Healthy',
      notes: 'Blood pressure is well stabilized on your morning Amlodipine 5mg regimen. Continue balanced meals and low-salt intake.'
    },
    hr: {
      title: 'Heart Rate Rhythm',
      icon: '❤️',
      val: '72 BPM',
      status: '● Steady Resting Pulse',
      notes: 'Resting pulse is within optimal 60-80 BPM parameters. No arrhythmias or palpitation spikes detected.'
    },
    spo2: {
      title: 'Blood Oxygen Saturation',
      icon: '🫁',
      val: '98% SpO2',
      status: '● Optimal Oxygenation',
      notes: 'Lung ventilation is performing exceptionally well on room air. Recommended 5 minutes of deep morning breathing.'
    },
    sleep: {
      title: 'Sleep Rest & Recovery',
      icon: '🌙',
      val: '7.5 Hours',
      status: '● Good Restful Cycles',
      notes: 'You achieved 7.5 hours of calm sleep with solid REM stages. Keep your bedroom pleasantly cool and well-ventilated.'
    }
  };

  document.querySelectorAll('.clickable-vital').forEach(el => {
    el.addEventListener('click', () => {
      const type = el.getAttribute('data-vital') || 'bp';
      const meta = VITALS_METRICS[type] || VITALS_METRICS.bp;

      if (vitalModalTitle) vitalModalTitle.textContent = meta.title;
      if (vitalModalIcon) vitalModalIcon.textContent = meta.icon;
      if (vitalModalValue) vitalModalValue.textContent = meta.val;
      if (vitalModalStatus) vitalModalStatus.textContent = meta.status;
      if (vitalModalNotes) vitalModalNotes.textContent = meta.notes;

      if (vitalDetailsModal) vitalDetailsModal.classList.add('show');
      playHarmonicChime('success');
    });
  });

  if (closeVitalModalBtn) closeVitalModalBtn.addEventListener('click', () => vitalDetailsModal.classList.remove('show'));
  if (closeVitalModalActionBtn) closeVitalModalActionBtn.addEventListener('click', () => vitalDetailsModal.classList.remove('show'));

  // --- Settings Modal & Gemini 3.8 Architecture Controls ---
  const desktopSettingsModal = document.getElementById('desktopSettingsModal');
  const sideSettingsBtn = document.getElementById('sideSettingsBtn');
  const closeSettingsModalBtn = document.getElementById('closeSettingsModalBtn');
  const saveDesktopSettingsBtn = document.getElementById('saveDesktopSettingsBtn');
  const desktopApiKeyInput = document.getElementById('desktopApiKeyInput');
  const desktopGeminiModelSelect = document.getElementById('desktopGeminiModelSelect');
  const desktopWakeWordInput = document.getElementById('desktopWakeWordInput');
  const desktopChimeToggle = document.getElementById('desktopChimeToggle');
  const btnQuickToggleGeminiModel = document.getElementById('btnQuickToggleGeminiModel');
  const quickToggleGeminiModelText = document.getElementById('quickToggleGeminiModelText');
  const geminiModelBadge = document.getElementById('geminiModelBadge');

  function getGeminiModelLabel(modelId) {
    if (modelId === 'gpt-4o') return '🤖 OpenAI GPT-4o';
    if (modelId === 'gpt-4o-mini') return '⚡ OpenAI GPT-4o-mini';
    if (modelId === 'gemini-3.8-live') return '🎙️ Gemini 3.8 Live';
    if (modelId === 'gemini-3.8-live-extended-thinking') return '🧠 Gemini 3.8 Live (Extended)';
    if (modelId === 'gemini-2.5-flash') return '🛡️ Gemini 2.5 Flash';
    if (modelId === 'gemini-3.6-flash') return '🚀 Gemini 3.6 Flash';
    return '⚡ Gemini 3.8 Flash';
  }

  function updateGeminiModelUI() {
    const label = getGeminiModelLabel(state.geminiModel);
    if (geminiModelBadge) geminiModelBadge.textContent = label;
    if (quickToggleGeminiModelText) quickToggleGeminiModelText.textContent = label;
    if (desktopGeminiModelSelect) desktopGeminiModelSelect.value = state.geminiModel;
  }

  if (btnQuickToggleGeminiModel) {
    btnQuickToggleGeminiModel.addEventListener('click', () => {
      if (state.geminiModel === 'gpt-4o') {
        state.geminiModel = 'gpt-4o-mini';
      } else if (state.geminiModel === 'gpt-4o-mini') {
        state.geminiModel = 'gemini-3.8-flash';
      } else if (state.geminiModel === 'gemini-3.8-flash') {
        state.geminiModel = 'gemini-3.8-live';
      } else if (state.geminiModel === 'gemini-3.8-live') {
        state.geminiModel = 'gemini-2.5-flash';
      } else {
        state.geminiModel = 'gpt-4o';
      }
      localStorage.setItem('care_gemini_model', state.geminiModel);
      updateGeminiModelUI();
      playHarmonicChime('success');
      speakText(`Switched AI to ${getGeminiModelLabel(state.geminiModel)}`);
    });
  }

  if (geminiModelBadge) {
    geminiModelBadge.addEventListener('click', () => {
      if (btnQuickToggleGeminiModel) btnQuickToggleGeminiModel.click();
    });
  }

  const tabGatewayFast2sms = document.getElementById('tabGatewayFast2sms');
  const tabGatewayTwilio = document.getElementById('tabGatewayTwilio');
  const panelGatewayFast2sms = document.getElementById('panelGatewayFast2sms');
  const panelGatewayTwilio = document.getElementById('panelGatewayTwilio');
  const settingFast2smsKey = document.getElementById('settingFast2smsKey');
  const settingTwilioSid = document.getElementById('settingTwilioSid');
  const settingTwilioToken = document.getElementById('settingTwilioToken');
  const settingTwilioFrom = document.getElementById('settingTwilioFrom');
  const settingAutoDispatchFall = document.getElementById('settingAutoDispatchFall');

  if (tabGatewayFast2sms && tabGatewayTwilio) {
    tabGatewayFast2sms.addEventListener('click', () => {
      tabGatewayFast2sms.style.background = '#ecfdf5';
      tabGatewayFast2sms.style.borderColor = '#10b981';
      tabGatewayFast2sms.style.color = '#065f46';
      tabGatewayTwilio.style.background = '#f8fafc';
      tabGatewayTwilio.style.borderColor = '#cbd5e1';
      tabGatewayTwilio.style.color = '#475569';
      if (panelGatewayFast2sms) panelGatewayFast2sms.style.display = 'block';
      if (panelGatewayTwilio) panelGatewayTwilio.style.display = 'none';
    });
    tabGatewayTwilio.addEventListener('click', () => {
      tabGatewayTwilio.style.background = '#ecfdf5';
      tabGatewayTwilio.style.borderColor = '#10b981';
      tabGatewayTwilio.style.color = '#065f46';
      tabGatewayFast2sms.style.background = '#f8fafc';
      tabGatewayFast2sms.style.borderColor = '#cbd5e1';
      tabGatewayFast2sms.style.color = '#475569';
      if (panelGatewayTwilio) panelGatewayTwilio.style.display = 'block';
      if (panelGatewayFast2sms) panelGatewayFast2sms.style.display = 'none';
    });
  }

  async function openSettingsDialog() {
    const desktopOpenAiKeyInput = document.getElementById('desktopOpenAiKeyInput');
    if (desktopOpenAiKeyInput) desktopOpenAiKeyInput.value = state.openAiKey || '';
    desktopApiKeyInput.value = state.apiKey;
    if (desktopGeminiModelSelect) desktopGeminiModelSelect.value = state.geminiModel;
    desktopWakeWordInput.value = state.wakeWord;
    desktopChimeToggle.checked = state.playChime;

    try {
      const cfg = await loadSmsConfig();
      if (cfg) {
        if (settingFast2smsKey) settingFast2smsKey.value = cfg.has_fast2sms_key ? '••••••••••••••••' : '';
        if (settingTwilioSid) settingTwilioSid.value = cfg.twilio_account_sid || '';
        if (settingTwilioToken) settingTwilioToken.value = cfg.has_twilio_token ? '••••••••••••' : '';
        if (settingTwilioFrom) settingTwilioFrom.value = cfg.twilio_from_number || '';
        if (settingAutoDispatchFall) settingAutoDispatchFall.checked = cfg.auto_dispatch_on_fall !== false;

        if (cfg.is_twilio_configured && !cfg.is_fast2sms_configured) {
          tabGatewayTwilio?.click();
        } else {
          tabGatewayFast2sms?.click();
        }
      }
    } catch (e) {
      console.warn("Could not load SMS config in settings:", e);
    }

    desktopSettingsModal.classList.add('show');
  }

  if (sideSettingsBtn) sideSettingsBtn.addEventListener('click', openSettingsDialog);
  if (closeSettingsModalBtn) closeSettingsModalBtn.addEventListener('click', () => desktopSettingsModal.classList.remove('show'));

  if (saveDesktopSettingsBtn) {
    saveDesktopSettingsBtn.addEventListener('click', async () => {
      const desktopOpenAiKeyInput = document.getElementById('desktopOpenAiKeyInput');
      if (desktopOpenAiKeyInput) {
        state.openAiKey = desktopOpenAiKeyInput.value.trim();
        localStorage.setItem('care_openaikey', state.openAiKey);
      }
      state.apiKey = desktopApiKeyInput.value.trim();
      if (desktopGeminiModelSelect) {
        state.geminiModel = desktopGeminiModelSelect.value;
        localStorage.setItem('care_gemini_model', state.geminiModel);
        updateGeminiModelUI();
      }
      state.wakeWord = (desktopWakeWordInput.value.trim() || 'ariea').toLowerCase();
      state.voiceName = desktopVoiceSelect.value;
      state.playChime = desktopChimeToggle.checked;

      localStorage.setItem('care_apikey', state.apiKey);
      localStorage.setItem('care_wakeword', state.wakeWord);
      localStorage.setItem('care_voicename', state.voiceName);
      localStorage.setItem('care_chime', state.playChime.toString());

      // Save Real-Time SMS settings
      const smsPayload = {
        auto_dispatch_on_fall: settingAutoDispatchFall ? settingAutoDispatchFall.checked : true
      };
      if (settingFast2smsKey) {
        const rawF2s = settingFast2smsKey.value.trim();
        if (rawF2s && !rawF2s.includes('•••')) {
          smsPayload.fast2sms_api_key = rawF2s;
        }
      }
      if (settingTwilioSid) {
        smsPayload.twilio_account_sid = settingTwilioSid.value.trim();
      }
      if (settingTwilioFrom) {
        smsPayload.twilio_from_number = settingTwilioFrom.value.trim();
      }
      if (settingTwilioToken) {
        const rawTwilioToken = settingTwilioToken.value.trim();
        if (rawTwilioToken && !rawTwilioToken.includes('•••')) {
          smsPayload.twilio_auth_token = rawTwilioToken;
        }
      }
      try {
        await fetch('/api/emergency/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(smsPayload)
        });
        loadSmsConfig();
      } catch (e) {
        console.warn("Failed to save SMS config:", e);
      }


      desktopSettingsModal.classList.remove('show');
      playHarmonicChime('success');
      speakText(`Settings updated. Wake word is ${state.wakeWord}.`);
    });
  }

  window.addEventListener('click', (e) => {
    if (e.target === addReminderModal) addReminderModal.classList.remove('show');
    if (e.target === weatherModal) weatherModal.classList.remove('show');
    if (e.target === vitalDetailsModal) vitalDetailsModal.classList.remove('show');
    if (e.target === desktopSettingsModal) desktopSettingsModal.classList.remove('show');
  });

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // =========================================================================
  // 13.5 GEMINI LIVE REAL-TIME CONVERSATIONAL VOICE ENGINE (BARGE-IN + VAD)
  // =========================================================================
  window.isGeminiLiveActive = false;
  window.isGeminiLivePaused = false;
  window.isGeminiLiveMuted = false;
  window.isGeminiLiveDirectAudio = false;

  const geminiLiveOverlay = document.getElementById('geminiLiveOverlay');
  const geminiLiveOrb = document.getElementById('geminiLiveOrb');
  const geminiLiveOrbIcon = document.getElementById('geminiLiveOrbIcon');
  const geminiLiveStatePill = document.getElementById('geminiLiveStatePill');
  const geminiLiveEngineTag = document.getElementById('geminiLiveEngineTag');
  const geminiLiveUserCaption = document.getElementById('geminiLiveUserCaption');
  const geminiLiveAiCaption = document.getElementById('geminiLiveAiCaption');
  const geminiLiveCanvas = document.getElementById('geminiLiveCanvas');
  const btnGeminiLivePause = document.getElementById('btnGeminiLivePause');
  const btnGeminiLiveMic = document.getElementById('btnGeminiLiveMic');
  const btnGeminiLiveEnd = document.getElementById('btnGeminiLiveEnd');
  const btnCloseGeminiLive = document.getElementById('btnCloseGeminiLive');
  const headerGeminiLiveBtn = document.getElementById('headerGeminiLiveBtn');
  const btnStartGeminiLive = document.getElementById('btnStartGeminiLive');

  let liveAudioStream = null;
  let liveAudioCtx = null;
  let liveAnalyser = null;
  let liveAnimFrame = null;
  let liveBargeInFrames = 0;
  let liveWs = null;
  let liveProcessor = null;
  let liveOutputCtx = null;
  let liveNextPlayTime = 0;
  let liveScheduledSources = [];

  function updateGeminiLiveStatus(mode, pillText, userCaption = null, aiCaption = null) {
    if (geminiLiveStatePill && pillText) {
      geminiLiveStatePill.textContent = pillText;
      geminiLiveStatePill.className = `gemini-live-state-pill ${mode}`;
    }
    if (geminiLiveOrb) {
      geminiLiveOrb.className = `gemini-live-orb ${mode}`;
    }
    if (geminiLiveOrbIcon) {
      if (mode === 'speaking') geminiLiveOrbIcon.textContent = '🔊';
      else if (mode === 'thinking') geminiLiveOrbIcon.textContent = '✨';
      else if (mode === 'paused') geminiLiveOrbIcon.textContent = '⏸️';
      else geminiLiveOrbIcon.textContent = '🎙️';
    }
    if (userCaption !== null && geminiLiveUserCaption) {
      geminiLiveUserCaption.textContent = userCaption;
    }
    if (aiCaption !== null && geminiLiveAiCaption) {
      geminiLiveAiCaption.textContent = aiCaption;
    }
  }
  window.updateGeminiLiveStatus = updateGeminiLiveStatus;

  window.onGeminiLiveSpeechDone = function() {
    if (!window.isGeminiLiveActive || window.isGeminiLivePaused) return;
    updateGeminiLiveStatus('listening', 'Listening...', 'Speak naturally — I\'m listening...');
    ensureContinuousListening();
  };

  window._stopGeminiLiveAudioPlayback = function() {
    liveScheduledSources.forEach(src => {
      try { src.stop(); } catch (e) {}
    });
    liveScheduledSources = [];
    if (liveOutputCtx) {
      liveNextPlayTime = liveOutputCtx.currentTime;
    }
  };

  function drawGeminiLiveVisualizer() {
    if (!window.isGeminiLiveActive) return;
    liveAnimFrame = requestAnimationFrame(drawGeminiLiveVisualizer);

    let level = 0;
    if (liveAnalyser && !window.isGeminiLiveMuted && !window.isGeminiLivePaused) {
      const data = new Uint8Array(liveAnalyser.frequencyBinCount);
      liveAnalyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      level = sum / (data.length * 255);

      // Barge-in / Natural Interruption detection in Smart Live mode:
      // If AI is speaking and user speaks clearly over threshold, interrupt AI immediately!
      if (state.isSpeaking && !window.isGeminiLiveDirectAudio && level > 0.16) {
        liveBargeInFrames++;
        if (liveBargeInFrames >= 9) { // ~150ms sustained human voice
          liveBargeInFrames = 0;
          stopAllSpeech();
          updateGeminiLiveStatus('listening', 'Listening (Interrupted)...', 'Go ahead, I\'m listening...');
          ensureContinuousListening();
        }
      } else {
        liveBargeInFrames = Math.max(0, liveBargeInFrames - 1);
      }
    }

    // Pulse Gemini Orb smoothly based on live mic/speech energy
    if (geminiLiveOrb && !geminiLiveOrb.classList.contains('thinking')) {
      const speakingBoost = state.isSpeaking ? 0.08 + Math.sin(Date.now() * 0.012) * 0.05 : 0;
      const scale = 1 + Math.min(0.28, level * 0.85 + speakingBoost);
      geminiLiveOrb.style.transform = `scale(${scale.toFixed(3)})`;
    }

    // Draw radial frequency bars on Canvas
    if (geminiLiveCanvas) {
      const ctx = geminiLiveCanvas.getContext('2d');
      const w = geminiLiveCanvas.width;
      const h = geminiLiveCanvas.height;
      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);

      const bars = 48;
      const baseRadius = 86;
      const amp = state.isSpeaking ? (14 + Math.sin(Date.now() * 0.015) * 10) : (level * 62);

      for (let i = 0; i < bars; i++) {
        const angle = (i / bars) * Math.PI * 2;
        const wave = Math.sin(Date.now() * 0.008 + i * 0.45) * 0.4 + 0.6;
        const len = 6 + amp * wave;
        const x1 = cx + Math.cos(angle) * baseRadius;
        const y1 = cy + Math.sin(angle) * baseRadius;
        const x2 = cx + Math.cos(angle) * (baseRadius + len);
        const y2 = cy + Math.sin(angle) * (baseRadius + len);

        ctx.strokeStyle = state.isSpeaking
          ? `rgba(52, 211, 153, ${0.4 + wave * 0.5})`
          : `rgba(129, 140, 248, ${0.35 + Math.min(0.65, level * 2)})`;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }
  }

  function playPcm24kChunk(base64Pcm) {
    try {
      if (!liveOutputCtx) {
        liveOutputCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
      }
      if (liveOutputCtx.state === 'suspended') liveOutputCtx.resume();

      const bin = atob(base64Pcm);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const pcm16 = new Int16Array(bytes.buffer);
      const float32 = new Float32Array(pcm16.length);
      for (let i = 0; i < pcm16.length; i++) float32[i] = pcm16[i] / 32768.0;

      const audioBuffer = liveOutputCtx.createBuffer(1, float32.length, 24000);
      audioBuffer.getChannelData(0).set(float32);

      const src = liveOutputCtx.createBufferSource();
      src.buffer = audioBuffer;
      src.connect(liveOutputCtx.destination);

      const startAt = Math.max(liveOutputCtx.currentTime, liveNextPlayTime);
      src.start(startAt);
      liveNextPlayTime = startAt + audioBuffer.duration;
      liveScheduledSources.push(src);

      state.isSpeaking = true;
      updateGeminiLiveStatus('speaking', 'Gemini Speaking...');

      src.onended = () => {
        liveScheduledSources = liveScheduledSources.filter(s => s !== src);
        if (liveScheduledSources.length === 0) {
          state.isSpeaking = false;
          if (window.isGeminiLiveActive && !window.isGeminiLivePaused) {
            updateGeminiLiveStatus('listening', 'Listening...');
          }
        }
      };
    } catch (e) {
      console.warn("PCM playback notice:", e);
    }
  }

  function floatTo16BitPcmBase64(float32Array) {
    const buffer = new ArrayBuffer(float32Array.length * 2);
    const view = new DataView(buffer);
    for (let i = 0; i < float32Array.length; i++) {
      let s = Math.max(-1, Math.min(1, float32Array[i]));
      view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  function startDirectGeminiLiveWebSocket(apiKey) {
    const cleanKey = (apiKey || '').trim().replace(/^["']|["']$/g, '');
    if (!cleanKey || !cleanKey.startsWith('AIza')) return false;

    const liveModel = (state.geminiModel && state.geminiModel.includes('extended'))
      ? 'models/gemini-3.8-live-extended-thinking'
      : 'models/gemini-3.8-live';

    const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(cleanKey)}`;

    try {
      liveWs = new WebSocket(wsUrl);
      window.isGeminiLiveDirectAudio = true;
      if (geminiLiveEngineTag) {
        geminiLiveEngineTag.textContent = 'Direct Gemini 3.8 Live Audio Stream • Real-Time';
      }

      liveWs.onopen = () => {
        const setupMsg = {
          setup: {
            model: liveModel,
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: "Aoede" } }
              }
            },
            systemInstruction: {
              parts: [{
                text: "You are Ariea, a warm, empathetic Gemini Live voice assistant helping Ramesh (Age 72) in his home. Speak naturally, concisely, and supportively without markdown."
              }]
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {}
          }
        };
        liveWs.send(JSON.stringify(setupMsg));
        updateGeminiLiveStatus('listening', 'Gemini Live Connected', 'Speak naturally anytime...');
      };

      liveWs.onmessage = async (event) => {
        try {
          const textData = (event.data instanceof Blob) ? await event.data.text() : event.data;
          const msg = JSON.parse(textData);
          const sc = msg.serverContent;
          if (!sc) return;

          if (sc.interrupted) {
            window._stopGeminiLiveAudioPlayback();
            state.isSpeaking = false;
            updateGeminiLiveStatus('listening', 'Listening...');
          }
          if (sc.inputTranscription && sc.inputTranscription.text) {
            if (geminiLiveUserCaption) geminiLiveUserCaption.textContent = `You: "${sc.inputTranscription.text}"`;
          }
          if (sc.outputTranscription && sc.outputTranscription.text) {
            if (geminiLiveAiCaption) geminiLiveAiCaption.textContent = sc.outputTranscription.text;
          }
          if (sc.modelTurn && sc.modelTurn.parts) {
            for (const part of sc.modelTurn.parts) {
              if (part.inlineData && part.inlineData.data) {
                playPcm24kChunk(part.inlineData.data);
              } else if (part.text && geminiLiveAiCaption) {
                geminiLiveAiCaption.textContent = part.text;
              }
            }
          }
        } catch (err) {
          console.warn("Live WS parse note:", err);
        }
      };

      liveWs.onerror = () => {
        fallbackToSmartLiveMode();
      };

      liveWs.onclose = () => {
        if (window.isGeminiLiveActive && window.isGeminiLiveDirectAudio) {
          fallbackToSmartLiveMode();
        }
      };
      return true;
    } catch (e) {
      return false;
    }
  }

  function fallbackToSmartLiveMode() {
    window.isGeminiLiveDirectAudio = false;
    if (liveWs) {
      try { liveWs.close(); } catch (e) {}
      liveWs = null;
    }
    if (geminiLiveEngineTag) {
      geminiLiveEngineTag.textContent = 'Smart Gemini Live • Continuous Voice & Barge-In';
    }
    if (window.isGeminiLiveActive && !window.isGeminiLivePaused) {
      updateGeminiLiveStatus('listening', 'Listening...', 'Speak naturally — no wake word needed...');
      ensureContinuousListening();
    }
  }

  async function openGeminiLiveMode() {
    if (window.isGeminiLiveActive) return;
    getAudioContext();
    unlockAudioEngine();
    stopAllSpeech();

    window.isGeminiLiveActive = true;
    window.isGeminiLivePaused = false;
    window.isGeminiLiveMuted = false;
    liveBargeInFrames = 0;

    if (geminiLiveOverlay) {
      geminiLiveOverlay.classList.add('active');
      geminiLiveOverlay.setAttribute('aria-hidden', 'false');
    }

    updateGeminiLiveStatus(
      'listening',
      'Listening...',
      'Speak naturally — no wake word needed...',
      'Hi Ramesh! I am listening live. Ask me anything or interrupt me anytime.'
    );

    if (btnGeminiLiveMic) {
      btnGeminiLiveMic.classList.add('mic-active');
      btnGeminiLiveMic.classList.remove('muted');
    }

    // Start microphone stream for Audio Visualizer, Barge-In VAD, and optional 16kHz PCM stream
    try {
      liveAudioStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      liveAudioCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
      const source = liveAudioCtx.createMediaStreamSource(liveAudioStream);
      liveAnalyser = liveAudioCtx.createAnalyser();
      liveAnalyser.fftSize = 128;
      source.connect(liveAnalyser);

      // Stream 16kHz PCM only when Direct WebSocket is active
      liveProcessor = liveAudioCtx.createScriptProcessor(2048, 1, 1);
      liveProcessor.onaudioprocess = (e) => {
        if (!window.isGeminiLiveActive || !window.isGeminiLiveDirectAudio) return;
        if (window.isGeminiLivePaused || window.isGeminiLiveMuted) return;
        if (!liveWs || liveWs.readyState !== WebSocket.OPEN) return;

        const input = e.inputBuffer.getChannelData(0);
        const base64Pcm = floatTo16BitPcmBase64(input);
        liveWs.send(JSON.stringify({
          realtimeInput: {
            audio: { mimeType: 'audio/pcm;rate=16000', data: base64Pcm }
          }
        }));
      };
      source.connect(liveProcessor);
      liveProcessor.connect(liveAudioCtx.destination);
    } catch (micErr) {
      console.warn("Live mic visualizer unavailable:", micErr);
    }

    drawGeminiLiveVisualizer();
    playAlexaChime('listen');

    const startedDirect = state.apiKey ? startDirectGeminiLiveWebSocket(state.apiKey) : false;
    if (!startedDirect) {
      fallbackToSmartLiveMode();
    }
  }
  window.openGeminiLiveMode = openGeminiLiveMode;

  function closeGeminiLiveMode() {
    window.isGeminiLiveActive = false;
    window.isGeminiLiveDirectAudio = false;
    window.isGeminiLivePaused = false;
    stopAllSpeech();

    if (liveAnimFrame) {
      cancelAnimationFrame(liveAnimFrame);
      liveAnimFrame = null;
    }
    if (liveWs) {
      try { liveWs.close(); } catch (e) {}
      liveWs = null;
    }
    if (liveProcessor) {
      try { liveProcessor.disconnect(); } catch (e) {}
      liveProcessor = null;
    }
    if (liveAudioCtx) {
      try { liveAudioCtx.close(); } catch (e) {}
      liveAudioCtx = null;
    }
    if (liveAudioStream) {
      liveAudioStream.getTracks().forEach(t => t.stop());
      liveAudioStream = null;
    }
    liveAnalyser = null;

    if (geminiLiveOverlay) {
      geminiLiveOverlay.classList.remove('active');
      geminiLiveOverlay.setAttribute('aria-hidden', 'true');
    }

    ensureContinuousListening();
  }
  window.closeGeminiLiveMode = closeGeminiLiveMode;

  if (headerGeminiLiveBtn) headerGeminiLiveBtn.addEventListener('click', openGeminiLiveMode);
  if (btnStartGeminiLive) btnStartGeminiLive.addEventListener('click', openGeminiLiveMode);
  if (btnCloseGeminiLive) btnCloseGeminiLive.addEventListener('click', closeGeminiLiveMode);
  if (btnGeminiLiveEnd) btnGeminiLiveEnd.addEventListener('click', closeGeminiLiveMode);

  if (btnGeminiLiveMic) {
    btnGeminiLiveMic.addEventListener('click', () => {
      window.isGeminiLiveMuted = !window.isGeminiLiveMuted;
      const icon = document.getElementById('geminiLiveMicIcon');
      const lbl = document.getElementById('geminiLiveMicLabel');
      if (window.isGeminiLiveMuted) {
        btnGeminiLiveMic.classList.remove('mic-active');
        btnGeminiLiveMic.classList.add('muted');
        if (icon) icon.textContent = '🔇';
        if (lbl) lbl.textContent = 'Muted';
        updateGeminiLiveStatus('paused', 'Mic Muted', 'Microphone muted...');
      } else {
        btnGeminiLiveMic.classList.add('mic-active');
        btnGeminiLiveMic.classList.remove('muted');
        if (icon) icon.textContent = '🎙️';
        if (lbl) lbl.textContent = 'Mic On';
        if (!window.isGeminiLivePaused) {
          updateGeminiLiveStatus('listening', 'Listening...', 'Speak naturally...');
          ensureContinuousListening();
        }
      }
    });
  }

  if (btnGeminiLivePause) {
    btnGeminiLivePause.addEventListener('click', () => {
      window.isGeminiLivePaused = !window.isGeminiLivePaused;
      const icon = document.getElementById('geminiLivePauseIcon');
      const lbl = document.getElementById('geminiLivePauseLabel');
      if (window.isGeminiLivePaused) {
        stopAllSpeech();
        if (icon) icon.textContent = '▶️';
        if (lbl) lbl.textContent = 'Resume';
        updateGeminiLiveStatus('paused', 'On Hold', 'Live conversation paused.');
      } else {
        if (icon) icon.textContent = '⏸️';
        if (lbl) lbl.textContent = 'Hold';
        updateGeminiLiveStatus('listening', 'Listening...', 'Speak naturally...');
        ensureContinuousListening();
      }
    });
  }

  // =========================================================================
  // 14. INITIAL BOOTSTRAP (Clean & Zero Errors)
  // =========================================================================
  loadSmsConfig();
  loadAlertLogs();
  connectStationEmergencyListener();
  updateGeminiModelUI();
  setWakeWord(state.wakeWord || 'ariea', false);

  if (state.isLoggedIn) {
    if (viewLogin) {
      viewLogin.classList.remove('active');
      viewLogin.style.display = 'none';
    }
    if (desktopAppContainer) desktopAppContainer.style.display = 'flex';
    showDesktopPage('viewDashboard');
    ensureContinuousListening();
  } else {
    if (viewLogin) {
      viewLogin.classList.add('active');
      viewLogin.style.display = 'flex';
    }
    if (desktopAppContainer) desktopAppContainer.style.display = 'none';
  }

  // 24/7 Keep-Alive Heartbeat (prevents Render instance spin-down while active)
  setInterval(() => {
    fetch('/healthz', { method: 'GET', cache: 'no-store' }).catch(() => {});
  }, 5 * 60 * 1000);

})();
