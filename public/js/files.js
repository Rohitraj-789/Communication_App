const FilesModule = (function () {
  let socket = null;
  let currentRoomCode = null;
  let fileDropzone, fileInput, filesListContainer, filesBadge;
  let fileCount = 0;

  function init() {
    fileDropzone = document.getElementById('fileDropzone');
    fileInput = document.getElementById('fileInput');
    filesListContainer = document.getElementById('filesListContainer');
    filesBadge = document.getElementById('filesBadge');

    setupEventListeners();
  }

  function setupEventListeners() {
    fileDropzone?.addEventListener('click', () => fileInput?.click());

    fileDropzone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      fileDropzone.style.borderColor = 'var(--primary)';
      fileDropzone.style.background = 'rgba(99, 102, 241, 0.15)';
    });

    fileDropzone?.addEventListener('dragleave', () => {
      fileDropzone.style.borderColor = 'var(--border-glass)';
      fileDropzone.style.background = 'rgba(30, 41, 59, 0.3)';
    });

    fileDropzone?.addEventListener('drop', (e) => {
      e.preventDefault();
      fileDropzone.style.borderColor = 'var(--border-glass)';
      fileDropzone.style.background = 'rgba(30, 41, 59, 0.3)';
      if (e.dataTransfer.files.length > 0) {
        uploadFile(e.dataTransfer.files[0]);
      }
    });

    fileInput?.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        uploadFile(e.target.files[0]);
      }
    });
  }

  async function uploadFile(file) {
    if (!currentRoomCode) {
      alert('You must be in an active meeting room to upload files.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('roomCode', currentRoomCode);

    const user = Auth.getUser();
    if (user) {
      formData.append('uploaderName', user.name);
    }

    try {
      fileDropzone.style.opacity = '0.5';
      const headers = {};
      const token = Auth.getToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/files/upload', {
        method: 'POST',
        headers,
        body: formData
      });

      const data = await res.json();
      fileDropzone.style.opacity = '1';

      if (!res.ok) throw new Error(data.error || 'Upload failed');

      appendFileItem(data.file);

      // Notify other room participants
      if (socket) {
        socket.emit('file-shared-notification', data.file);
      }

      fileInput.value = '';
    } catch (err) {
      fileDropzone.style.opacity = '1';
      alert(`File upload failed: ${err.message}`);
    }
  }

  async function loadRoomFiles(roomCode) {
    currentRoomCode = roomCode;
    filesListContainer.innerHTML = '';
    fileCount = 0;
    updateBadge();

    try {
      const res = await fetch(`/api/files/room/${roomCode}`);
      const data = await res.json();

      if (res.ok && Array.isArray(data.files)) {
        data.files.forEach(f => appendFileItem(f, false));
      }
    } catch (err) {
      console.warn('Failed to load room files:', err);
    }
  }

  function appendFileItem(fileRecord, incrementBadge = true) {
    if (!filesListContainer) return;

    fileCount++;
    if (incrementBadge) updateBadge();

    const sizeMB = (fileRecord.file_size / (1024 * 1024)).toFixed(2);
    const item = document.createElement('div');
    item.className = 'file-item';

    let iconClass = 'ri-file-line';
    if (fileRecord.file_type.includes('image')) iconClass = 'ri-image-line';
    else if (fileRecord.file_type.includes('pdf')) iconClass = 'ri-file-pdf-line';
    else if (fileRecord.file_type.includes('zip') || fileRecord.file_type.includes('rar')) iconClass = 'ri-folder-zip-line';

    item.innerHTML = `
      <div class="file-info">
        <div class="file-icon"><i class="${iconClass}"></i></div>
        <div class="file-details">
          <h4 title="${escapeHtml(fileRecord.original_name)}">${escapeHtml(fileRecord.original_name)}</h4>
          <p>${sizeMB} MB • ${escapeHtml(fileRecord.uploaded_by)}</p>
        </div>
      </div>
      <a href="${fileRecord.downloadUrl}" target="_blank" class="btn btn-secondary" style="padding: 6px 12px; font-size: 0.8rem;" download>
        <i class="ri-download-2-line"></i>
      </a>
    `;

    filesListContainer.prepend(item);
  }

  function updateBadge() {
    if (!filesBadge) return;
    if (fileCount > 0) {
      filesBadge.textContent = fileCount;
      filesBadge.style.display = 'flex';
    } else {
      filesBadge.style.display = 'none';
    }
  }

  function setSocket(s) {
    socket = s;
    if (!socket) return;

    socket.on('file-shared-notification', (fileRecord) => {
      appendFileItem(fileRecord, true);
    });
  }

  function escapeHtml(str) {
    return str ? str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') : '';
  }

  return {
    init,
    setSocket,
    loadRoomFiles
  };
})();

document.addEventListener('DOMContentLoaded', FilesModule.init);
