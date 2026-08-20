const RoomManager = (function () {
  let socket = null;
  let currentRoomCode = null;
  let timerInterval = null;
  let secondsElapsed = 0;

  const sideDrawer = document.getElementById('sideDrawer');
  const roomCodeDisplay = document.getElementById('roomCodeDisplay');
  const currentRoomCodeText = document.getElementById('currentRoomCodeText');
  const callTimerDisplay = document.getElementById('callTimerDisplay');

  const btnToggleChat = document.getElementById('btnToggleChat');
  const btnToggleWhiteboard = document.getElementById('btnToggleWhiteboard');
  const btnToggleFiles = document.getElementById('btnToggleFiles');
  const btnToggleParticipants = document.getElementById('btnToggleParticipants');
  const btnRaiseHand = document.getElementById('btnRaiseHand');
  const btnReactionTrigger = document.getElementById('btnReactionTrigger');
  const reactionPicker = document.getElementById('reactionPicker');
  const closeDrawerBtn = document.getElementById('closeDrawerBtn');

  function init() {
    setupEventListeners();
  }

  function setupEventListeners() {
    // Drawer buttons
    btnToggleChat?.addEventListener('click', () => toggleDrawer('chatTab', btnToggleChat));
    btnToggleWhiteboard?.addEventListener('click', () => toggleDrawer('whiteboardTab', btnToggleWhiteboard));
    btnToggleFiles?.addEventListener('click', () => toggleDrawer('filesTab', btnToggleFiles));
    btnToggleParticipants?.addEventListener('click', () => toggleDrawer('participantsTab', btnToggleParticipants));
    closeDrawerBtn?.addEventListener('click', closeDrawer);

    // Tab buttons inside drawer
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetTab = btn.getAttribute('data-tab');
        switchTab(targetTab);
      });
    });

    // Copy Room Code
    roomCodeDisplay?.addEventListener('click', () => {
      if (!currentRoomCode) return;
      navigator.clipboard.writeText(currentRoomCode);
      const originalText = currentRoomCodeText.textContent;
      currentRoomCodeText.textContent = 'COPIED!';
      setTimeout(() => {
        currentRoomCodeText.textContent = originalText;
      }, 1500);
    });

    // Reactions
    btnReactionTrigger?.addEventListener('click', (e) => {
      e.stopPropagation();
      const currentDisplay = reactionPicker.style.display;
      reactionPicker.style.display = currentDisplay === 'flex' ? 'none' : 'flex';
    });

    document.addEventListener('click', (e) => {
      if (reactionPicker && !reactionPicker.contains(e.target) && e.target !== btnReactionTrigger) {
        reactionPicker.style.display = 'none';
      }
    });

    const emojiBtns = document.querySelectorAll('.emoji-btn');
    emojiBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const emoji = btn.textContent;
        sendReaction(emoji);
        reactionPicker.style.display = 'none';
      });
    });

    // Hand raise
    let isHandRaised = false;
    btnRaiseHand?.addEventListener('click', () => {
      isHandRaised = !isHandRaised;
      btnRaiseHand.classList.toggle('active', isHandRaised);
      if (socket) {
        socket.emit('update-media-state', { isHandRaised });
      }
    });
  }

  function toggleDrawer(tabName, activeBtn) {
    const isCurrentlyClosed = sideDrawer.classList.contains('closed');
    const currentActiveBtn = document.querySelector('.controls-bar .btn-icon.active:not(#btnToggleMic):not(#btnToggleCam)');

    if (isCurrentlyClosed) {
      sideDrawer.classList.remove('closed');
      switchTab(tabName);
    } else {
      const activeTabPane = document.querySelector('.tab-pane.active');
      if (activeTabPane && activeTabPane.id === tabName) {
        sideDrawer.classList.add('closed');
      } else {
        switchTab(tabName);
      }
    }

    // Refresh canvas size if whiteboard is opened
    if (tabName === 'whiteboardTab') {
      setTimeout(() => Whiteboard.resizeCanvas(), 50);
    }

    if (tabName === 'chatTab') {
      Chat.setChatActive(true);
    } else {
      Chat.setChatActive(false);
    }
  }

  function switchTab(tabName) {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    tabBtns.forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });

    tabPanes.forEach(pane => {
      pane.classList.toggle('active', pane.id === tabName);
    });

    if (tabName === 'whiteboardTab') {
      setTimeout(() => Whiteboard.resizeCanvas(), 50);
    }

    if (tabName === 'chatTab') {
      Chat.setChatActive(true);
    } else {
      Chat.setChatActive(false);
    }
  }

  function closeDrawer() {
    sideDrawer.classList.add('closed');
    Chat.setChatActive(false);
  }

  function startCallTimer() {
    stopCallTimer();
    secondsElapsed = 0;
    timerInterval = setInterval(() => {
      secondsElapsed++;
      const hrs = Math.floor(secondsElapsed / 3600);
      const mins = Math.floor((secondsElapsed % 3600) / 60);
      const secs = secondsElapsed % 60;
      const formatted = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      if (callTimerDisplay) {
        callTimerDisplay.innerHTML = `<i class="ri-time-line" style="color: var(--accent-teal);"></i> ${formatted}`;
      }
    }, 1000);
  }

  function stopCallTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = null;
  }

  function setRoomCode(code) {
    currentRoomCode = code;
    if (currentRoomCodeText) currentRoomCodeText.textContent = code;
  }

  function sendReaction(emoji) {
    if (socket) {
      socket.emit('send-reaction', { emoji });
    }
    showFloatingReaction(emoji);
  }

  function showFloatingReaction(emoji) {
    const container = document.getElementById('emojiContainer');
    if (!container) return;

    const el = document.createElement('div');
    el.className = 'reaction-bubble';
    el.textContent = emoji;

    // Randomize horizontal offset
    const randomLeft = 20 + Math.random() * 60;
    el.style.left = `${randomLeft}%`;

    container.appendChild(el);
    setTimeout(() => el.remove(), 2000);
  }

  function setSocket(s) {
    socket = s;
    if (!socket) return;

    socket.on('user-reaction', ({ emoji }) => {
      showFloatingReaction(emoji);
    });
  }

  return {
    init,
    setSocket,
    setRoomCode,
    startCallTimer,
    stopCallTimer,
    closeDrawer
  };
})();

document.addEventListener('DOMContentLoaded', RoomManager.init);
