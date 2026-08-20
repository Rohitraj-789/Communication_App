const WebRTCManager = (function () {
  let localStream = null;
  let screenStream = null;
  let socket = null;
  let isAudioMuted = false;
  let isVideoOff = false;
  let isScreenSharing = false;

  const peerConnections = new Map(); // socketId -> RTCPeerConnection

  const rtcConfig = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

  const localVideo = document.getElementById('localVideo');
  const localVideoTile = document.getElementById('localVideoTile');
  const localAvatarFallback = document.getElementById('localAvatarFallback');
  const videoGrid = document.getElementById('videoGrid');

  async function getLocalMedia() {
    if (localStream) return localStream;
    try {
      localStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: { width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      if (localVideo) {
        localVideo.srcObject = localStream;
      }
      setupAudioLevelMeter(localStream, 'localVideoTile');
      return localStream;
    } catch (err) {
      console.warn('Could not access camera/mic full permissions:', err);
      // Fallback to audio only or blank stream if camera not available
      try {
        localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        toggleCamera(false);
        return localStream;
      } catch (e) {
        console.error('No media devices available:', e);
        // Create dummy silent stream canvas stream
        localStream = createDummyStream();
        toggleCamera(false);
        return localStream;
      }
    }
  }

  function createDummyStream() {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 640, 360);
    const stream = canvas.captureStream(1);
    return stream;
  }

  function toggleAudio(override) {
    if (!localStream) return;
    isAudioMuted = override !== undefined ? !override : !isAudioMuted;
    localStream.getAudioTracks().forEach(track => {
      track.enabled = !isAudioMuted;
    });

    const micIcon = document.getElementById('localMicIcon');
    if (micIcon) {
      micIcon.className = `mic-status-icon ${isAudioMuted ? 'muted' : ''}`;
      micIcon.innerHTML = isAudioMuted ? '<i class="ri-mic-off-line"></i>' : '<i class="ri-mic-line"></i>';
    }

    if (socket) {
      socket.emit('update-media-state', { isAudioMuted, isVideoOff, isScreenSharing });
    }
    return isAudioMuted;
  }

  function toggleCamera(override) {
    if (!localStream) return;
    isVideoOff = override !== undefined ? !override : !isVideoOff;
    localStream.getVideoTracks().forEach(track => {
      track.enabled = !isVideoOff;
    });

    if (localVideo) localVideo.style.display = isVideoOff ? 'none' : 'block';
    if (localAvatarFallback) localAvatarFallback.style.display = isVideoOff ? 'flex' : 'none';

    if (socket) {
      socket.emit('update-media-state', { isAudioMuted, isVideoOff, isScreenSharing });
    }
    return isVideoOff;
  }

  async function toggleScreenShare() {
    if (isScreenSharing) {
      // Stop screen sharing
      if (screenStream) {
        screenStream.getTracks().forEach(t => t.stop());
        screenStream = null;
      }
      isScreenSharing = false;
      // Revert back to local video track
      const videoTrack = localStream.getVideoTracks()[0];
      peerConnections.forEach(pc => {
        const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender && videoTrack) sender.replaceTrack(videoTrack);
      });
      if (localVideo) localVideo.srcObject = localStream;
      localVideoTile.classList.remove('screenshare');
    } else {
      // Start screen sharing
      try {
        screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = screenStream.getVideoTracks()[0];

        screenTrack.onended = () => {
          if (isScreenSharing) toggleScreenShare();
        };

        peerConnections.forEach(pc => {
          const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
          if (sender) sender.replaceTrack(screenTrack);
        });

        if (localVideo) localVideo.srcObject = screenStream;
        localVideoTile.classList.add('screenshare');
        isScreenSharing = true;
      } catch (err) {
        console.warn('Screen sharing cancelled:', err);
        return false;
      }
    }

    if (socket) {
      socket.emit('update-media-state', { isAudioMuted, isVideoOff, isScreenSharing });
    }
    return isScreenSharing;
  }

  function setSocket(s) {
    socket = s;
    if (!socket) return;

    socket.on('user-joined', async ({ socketId, user }) => {
      console.log('Peer joined room:', socketId, user);
      await createPeerConnection(socketId, user, true);
    });

    socket.on('room-users', async ({ users }) => {
      for (const u of users) {
        await createPeerConnection(u.socketId, u, false);
      }
    });

    socket.on('signal-offer', async ({ senderSocketId, offer, user }) => {
      let pc = peerConnections.get(senderSocketId);
      if (!pc) {
        pc = await createPeerConnection(senderSocketId, user, false);
      }
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket.emit('signal-answer', {
        targetSocketId: senderSocketId,
        answer
      });
    });

    socket.on('signal-answer', async ({ senderSocketId, answer }) => {
      const pc = peerConnections.get(senderSocketId);
      if (pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      }
    });

    socket.on('signal-ice-candidate', async ({ senderSocketId, candidate }) => {
      const pc = peerConnections.get(senderSocketId);
      if (pc && candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error('Error adding ICE candidate:', err);
        }
      }
    });

    socket.on('user-media-state-changed', ({ socketId, mediaState }) => {
      updateRemoteMediaUI(socketId, mediaState);
    });

    socket.on('user-left', ({ socketId }) => {
      removePeerConnection(socketId);
    });
  }

  async function createPeerConnection(targetSocketId, user, isInitiator) {
    if (peerConnections.has(targetSocketId)) {
      return peerConnections.get(targetSocketId);
    }

    const pc = new RTCPeerConnection(rtcConfig);
    peerConnections.set(targetSocketId, pc);

    // Add local tracks to PeerConnection
    if (localStream) {
      localStream.getTracks().forEach(track => {
        pc.addTrack(track, localStream);
      });
    }

    // Handle ICE Candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('signal-ice-candidate', {
          targetSocketId,
          candidate: event.candidate
        });
      }
    };

    // Handle Remote Tracks
    pc.ontrack = (event) => {
      console.log('Received remote stream from:', targetSocketId);
      const remoteStream = event.streams[0];
      createRemoteVideoTile(targetSocketId, user, remoteStream);
      setupAudioLevelMeter(remoteStream, `tile_${targetSocketId}`);
    };

    if (isInitiator) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('signal-offer', {
        targetSocketId,
        offer
      });
    }

    return pc;
  }

  function createRemoteVideoTile(socketId, user, stream) {
    let tile = document.getElementById(`tile_${socketId}`);
    if (tile) {
      const video = tile.querySelector('video');
      if (video) video.srcObject = stream;
      return;
    }

    const userName = user?.name || `Guest_${socketId.substring(0, 4)}`;
    const avatarColor = user?.avatar_color || '#6366f1';
    const initial = userName.charAt(0).toUpperCase();

    tile = document.createElement('div');
    tile.className = 'video-tile';
    tile.id = `tile_${socketId}`;

    tile.innerHTML = `
      <video autoplay playsinline></video>
      <div class="avatar-fallback" id="fallback_${socketId}" style="display: none;">
        <div class="avatar-circle" style="background-color: ${avatarColor};">${initial}</div>
      </div>
      <div class="tile-overlay-info">
        <div class="tile-name-badge">
          <span>${escapeHtml(userName)}</span>
        </div>
        <div class="mic-status-icon" id="mic_${socketId}">
          <i class="ri-mic-line"></i>
        </div>
      </div>
    `;

    const video = tile.querySelector('video');
    video.srcObject = stream;
    videoGrid.appendChild(tile);
    updateGridCount();
  }

  function updateRemoteMediaUI(socketId, mediaState) {
    const tile = document.getElementById(`tile_${socketId}`);
    if (!tile) return;

    const video = tile.querySelector('video');
    const fallback = document.getElementById(`fallback_${socketId}`);
    const micIcon = document.getElementById(`mic_${socketId}`);

    if (mediaState.isVideoOff) {
      if (video) video.style.display = 'none';
      if (fallback) fallback.style.display = 'flex';
    } else {
      if (video) video.style.display = 'block';
      if (fallback) fallback.style.display = 'none';
    }

    if (micIcon) {
      micIcon.className = `mic-status-icon ${mediaState.isAudioMuted ? 'muted' : ''}`;
      micIcon.innerHTML = mediaState.isAudioMuted ? '<i class="ri-mic-off-line"></i>' : '<i class="ri-mic-line"></i>';
    }
  }

  function removePeerConnection(socketId) {
    const pc = peerConnections.get(socketId);
    if (pc) {
      pc.close();
      peerConnections.delete(socketId);
    }
    const tile = document.getElementById(`tile_${socketId}`);
    if (tile) tile.remove();
    updateGridCount();
  }

  function updateGridCount() {
    if (!videoGrid) return;
    const totalTiles = videoGrid.children.length;
    videoGrid.setAttribute('data-count', totalTiles);
  }

  function setupAudioLevelMeter(stream, tileId) {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const audioSource = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      audioSource.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      function checkVolume() {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;

        const tile = document.getElementById(tileId);
        if (tile) {
          if (average > 25) {
            tile.classList.add('speaking');
          } else {
            tile.classList.remove('speaking');
          }
        }
        requestAnimationFrame(checkVolume);
      }
      checkVolume();
    } catch (e) {
      console.warn('Audio level meter error:', e);
    }
  }

  function leaveCall() {
    peerConnections.forEach((pc) => pc.close());
    peerConnections.clear();

    if (localStream) {
      localStream.getTracks().forEach(t => t.stop());
      localStream = null;
    }
    if (screenStream) {
      screenStream.getTracks().forEach(t => t.stop());
      screenStream = null;
    }

    const tiles = videoGrid.querySelectorAll('.video-tile:not(#localVideoTile)');
    tiles.forEach(t => t.remove());
    updateGridCount();
  }

  function escapeHtml(str) {
    return str ? str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') : '';
  }

  return {
    getLocalMedia,
    setSocket,
    toggleAudio,
    toggleCamera,
    toggleScreenShare,
    leaveCall
  };
})();
