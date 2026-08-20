const App = (function () {
  let socket = null;
  let currentRoomCode = null;

  const lobbyView = document.getElementById('lobbyView');
  const roomView = document.getElementById('roomView');

  const startMeetingBtn = document.getElementById('startMeetingBtn');
  const joinMeetingBtn = document.getElementById('joinMeetingBtn');
  const joinRoomInput = document.getElementById('joinRoomInput');
  const btnLeaveRoom = document.getElementById('btnLeaveRoom');

  const lobbyPreviewVideo = document.getElementById('lobbyPreviewVideo');
  const lobbyAvatarFallback = document.getElementById('lobbyAvatarFallback');
  const lobbyAvatarCircle = document.getElementById('lobbyAvatarCircle');
  const lobbyMicToggle = document.getElementById('lobbyMicToggle');
  const lobbyCamToggle = document.getElementById('lobbyCamToggle');

  const btnToggleMic = document.getElementById('btnToggleMic');
  const btnToggleCam = document.getElementById('btnToggleCam');
  const btnShareScreen = document.getElementById('btnShareScreen');

  const securityBadgeBtn = document.getElementById('securityBadgeBtn');
  const securityModal = document.getElementById('securityModal');
  const closeSecurityModal = document.getElementById('closeSecurityModal');

  let lobbyAudioMuted = false;
  let lobbyVideoOff = false;

  function init() {
    setupSocket();
    setupEventListeners();
    setupLobbyPreview();
    checkUrlParams();
  }

  function setupSocket() {
    socket = io();

    socket.on('connect', () => {
      console.log('Connected to Socket.io server:', socket.id);
    });

    // Wire socket to feature modules
    WebRTCManager.setSocket(socket);
    Whiteboard.setSocket(socket);
    Chat.setSocket(socket);
    FilesModule.setSocket(socket);
    RoomManager.setSocket(socket);

    socket.on('room-users', ({ whiteboardHistory }) => {
      Whiteboard.loadHistory(whiteboardHistory);
    });
  }

  function setupEventListeners() {
    startMeetingBtn?.addEventListener('click', () => {
      const roomCode = generateRoomCode();
      joinRoom(roomCode);
    });

    joinMeetingBtn?.addEventListener('click', () => {
      const code = joinRoomInput.value.trim().toUpperCase();
      if (!code) {
        alert('Please enter a valid room code.');
        return;
      }
      joinRoom(code);
    });

    joinRoomInput?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        joinMeetingBtn?.click();
      }
    });

    btnLeaveRoom?.addEventListener('click', leaveMeeting);

    // Call media buttons
    btnToggleMic?.addEventListener('click', () => {
      const isMuted = WebRTCManager.toggleAudio();
      btnToggleMic.classList.toggle('active', !isMuted);
      btnToggleMic.classList.toggle('danger-active', isMuted);
      btnToggleMic.querySelector('i').className = isMuted ? 'ri-mic-off-line' : 'ri-mic-line';
    });

    btnToggleCam?.addEventListener('click', () => {
      const isOff = WebRTCManager.toggleCamera();
      btnToggleCam.classList.toggle('active', !isOff);
      btnToggleCam.classList.toggle('danger-active', isOff);
      btnToggleCam.querySelector('i').className = isOff ? 'ri-camera-off-line' : 'ri-camera-line';
    });

    btnShareScreen?.addEventListener('click', async () => {
      const isSharing = await WebRTCManager.toggleScreenShare();
      btnShareScreen.classList.toggle('active', isSharing);
    });

    // Security Modal
    securityBadgeBtn?.addEventListener('click', () => securityModal?.classList.add('active'));
    closeSecurityModal?.addEventListener('click', () => securityModal?.classList.remove('active'));

    // Lobby preview buttons
    lobbyMicToggle?.addEventListener('click', () => {
      lobbyAudioMuted = !lobbyAudioMuted;
      lobbyMicToggle.classList.toggle('active', !lobbyAudioMuted);
      lobbyMicToggle.classList.toggle('danger-active', lobbyAudioMuted);
      lobbyMicToggle.querySelector('i').className = lobbyAudioMuted ? 'ri-mic-off-line' : 'ri-mic-line';
    });

    lobbyCamToggle?.addEventListener('click', () => {
      lobbyVideoOff = !lobbyVideoOff;
      lobbyCamToggle.classList.toggle('active', !lobbyVideoOff);
      lobbyCamToggle.classList.toggle('danger-active', lobbyVideoOff);
      lobbyCamToggle.querySelector('i').className = lobbyVideoOff ? 'ri-camera-off-line' : 'ri-camera-line';
      if (lobbyPreviewVideo) lobbyPreviewVideo.style.display = lobbyVideoOff ? 'none' : 'block';
      if (lobbyAvatarFallback) lobbyAvatarFallback.style.display = lobbyVideoOff ? 'flex' : 'none';
    });

    document.getElementById('brandBtn')?.addEventListener('click', (e) => {
      e.preventDefault();
      if (currentRoomCode) {
        if (confirm('Leave current meeting and return to home?')) {
          leaveMeeting();
        }
      }
    });
  }

  async function setupLobbyPreview() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (lobbyPreviewVideo) lobbyPreviewVideo.srcObject = stream;
    } catch (e) {
      console.warn('Lobby camera preview error:', e);
      if (lobbyPreviewVideo) lobbyPreviewVideo.style.display = 'none';
      if (lobbyAvatarFallback) lobbyAvatarFallback.style.display = 'flex';
    }
  }

  function generateRoomCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  async function joinRoom(roomCode) {
    currentRoomCode = roomCode;
    const user = Auth.getUser() || {
      name: `Guest_${Math.floor(1000 + Math.random() * 9000)}`,
      avatar_color: '#6366f1'
    };

    // Update local video name badge
    const localNameBadge = document.getElementById('localUserNameBadge');
    const localAvatarCircle = document.getElementById('localAvatarCircle');
    if (localNameBadge) localNameBadge.textContent = user.name;
    if (localAvatarCircle) {
      localAvatarCircle.textContent = user.name.charAt(0).toUpperCase();
      localAvatarCircle.style.backgroundColor = user.avatar_color || '#6366f1';
    }

    // Switch view
    lobbyView.classList.remove('active');
    roomView.classList.add('active');

    // Get WebRTC Media
    await WebRTCManager.getLocalMedia();

    // Apply lobby mic/cam choices
    if (lobbyAudioMuted) WebRTCManager.toggleAudio(false);
    if (lobbyVideoOff) WebRTCManager.toggleCamera(false);

    // Join room over Socket
    socket.emit('join-room', { roomCode, user });

    // Load files
    FilesModule.loadRoomFiles(roomCode);

    // Set UI state
    RoomManager.setRoomCode(roomCode);
    RoomManager.startCallTimer();

    // Update URL query string
    window.history.pushState({}, '', `?room=${roomCode}`);
  }

  function leaveMeeting() {
    if (!currentRoomCode) return;

    WebRTCManager.leaveCall();
    RoomManager.stopCallTimer();
    RoomManager.closeDrawer();

    currentRoomCode = null;
    roomView.classList.remove('active');
    lobbyView.classList.add('active');

    window.history.pushState({}, '', window.location.pathname);
    setupLobbyPreview();
  }

  function checkUrlParams() {
    const urlParams = new URLSearchParams(window.location.search);
    const roomParam = urlParams.get('room');
    if (roomParam) {
      joinRoom(roomParam);
    }
  }

  return {
    init
  };
})();

document.addEventListener('DOMContentLoaded', App.init);
