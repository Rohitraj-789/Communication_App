const Chat = (function () {
  let socket = null;
  let chatForm, chatInput, messagesContainer, unreadBadge;
  let unreadCount = 0;
  let isChatActive = false;

  function init() {
    chatForm = document.getElementById('chatForm');
    chatInput = document.getElementById('chatInput');
    messagesContainer = document.getElementById('chatMessagesContainer');
    unreadBadge = document.getElementById('chatUnreadBadge');

    setupEventListeners();
  }

  function setupEventListeners() {
    chatForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const msg = chatInput.value.trim();
      if (!msg || !socket) return;

      socket.emit('send-chat-message', { message: msg });
      chatInput.value = '';
    });
  }

  function setSocket(s) {
    socket = s;
    if (!socket) return;

    socket.on('chat-history', (history) => {
      messagesContainer.innerHTML = `
        <div style="text-align: center; color: var(--text-dim); font-size: 0.8rem; margin: 12px 0;">
          <i class="ri-lock-line" style="color: var(--accent-emerald);"></i> Messages are encrypted & temporary for this room.
        </div>
      `;
      if (Array.isArray(history)) {
        history.forEach(item => {
          appendMessage({
            senderName: item.sender_name,
            message: item.message,
            created_at: item.created_at,
            isSelf: Auth.getUser() && Auth.getUser().name === item.sender_name
          });
        });
      }
    });

    socket.on('chat-message', (data) => {
      const isSelf = data.senderSocketId === socket.id;
      appendMessage({
        senderName: data.senderName,
        message: data.message,
        avatarColor: data.avatarColor,
        created_at: data.created_at,
        isSelf
      });

      if (!isChatActive && !isSelf) {
        unreadCount++;
        updateUnreadBadge();
      }
    });
  }

  function appendMessage({ senderName, message, avatarColor, created_at, isSelf }) {
    if (!messagesContainer) return;

    const timeStr = created_at ? new Date(created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const initial = senderName ? senderName.charAt(0).toUpperCase() : 'U';
    const bg = avatarColor || '#6366f1';

    const messageEl = document.createElement('div');
    messageEl.className = `chat-bubble ${isSelf ? 'self' : ''}`;

    messageEl.innerHTML = `
      ${!isSelf ? `<div class="user-avatar" style="width: 28px; height: 28px; font-size: 0.75rem; background-color: ${bg}; flex-shrink: 0;">${initial}</div>` : ''}
      <div style="display: flex; flex-direction: column;">
        <div class="chat-meta">
          <span style="font-weight: 600;">${isSelf ? 'You' : senderName}</span>
          <span>• ${timeStr}</span>
        </div>
        <div class="chat-content">
          ${escapeHtml(message)}
        </div>
      </div>
    `;

    messagesContainer.appendChild(messageEl);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function setChatActive(active) {
    isChatActive = active;
    if (active) {
      unreadCount = 0;
      updateUnreadBadge();
    }
  }

  function updateUnreadBadge() {
    if (!unreadBadge) return;
    if (unreadCount > 0) {
      unreadBadge.textContent = unreadCount > 9 ? '9+' : unreadCount;
      unreadBadge.style.display = 'flex';
    } else {
      unreadBadge.style.display = 'none';
    }
  }

  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  return {
    init,
    setSocket,
    setChatActive
  };
})();

document.addEventListener('DOMContentLoaded', Chat.init);
