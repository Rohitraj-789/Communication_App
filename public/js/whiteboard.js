const Whiteboard = (function () {
  let canvas, ctx;
  let isDrawing = false;
  let currentTool = 'pen'; // 'pen' | 'eraser'
  let currentColor = '#000000';
  let currentSize = 3;
  let lastPos = { x: 0, y: 0 };
  let socket = null;

  function init() {
    canvas = document.getElementById('whiteboardCanvas');
    if (!canvas) return;

    ctx = canvas.getContext('2d');
    resizeCanvas();

    window.addEventListener('resize', resizeCanvas);

    setupEventListeners();
  }

  function resizeCanvas() {
    if (!canvas || !canvas.parentElement) return;
    // Save current drawing content
    let tempImage;
    if (canvas.width > 0 && canvas.height > 0) {
      tempImage = ctx.getImageData(0, 0, canvas.width, canvas.height);
    }

    canvas.width = canvas.parentElement.clientWidth || 340;
    canvas.height = canvas.parentElement.clientHeight || 500;

    // Set canvas background to white
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (tempImage) {
      ctx.putImageData(tempImage, 0, 0);
    }
  }

  function setupEventListeners() {
    // Mouse events
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseleave', stopDrawing);

    // Touch events for mobile
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      startDrawing({ clientX: touch.clientX, clientY: touch.clientY });
    });

    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      draw({ clientX: touch.clientX, clientY: touch.clientY });
    });

    canvas.addEventListener('touchend', stopDrawing);

    // Tool switching
    const penBtn = document.getElementById('wbToolPen');
    const eraserBtn = document.getElementById('wbToolEraser');
    const clearBtn = document.getElementById('wbClearBtn');
    const saveBtn = document.getElementById('wbSaveBtn');
    const swatches = document.querySelectorAll('.color-swatch');

    penBtn?.addEventListener('click', () => {
      currentTool = 'pen';
      penBtn.classList.add('active');
      eraserBtn.classList.remove('active');
    });

    eraserBtn?.addEventListener('click', () => {
      currentTool = 'eraser';
      eraserBtn.classList.add('active');
      penBtn.classList.remove('active');
    });

    swatches.forEach(swatch => {
      swatch.addEventListener('click', () => {
        swatches.forEach(s => s.classList.remove('active'));
        swatch.classList.add('active');
        currentColor = swatch.getAttribute('data-color');
        currentTool = 'pen';
        penBtn?.classList.add('active');
        eraserBtn?.classList.remove('active');
      });
    });

    clearBtn?.addEventListener('click', () => {
      if (confirm('Clear the whiteboard for everyone in the room?')) {
        clearCanvasLocal();
        if (socket) socket.emit('whiteboard-clear');
      }
    });

    saveBtn?.addEventListener('click', () => {
      const link = document.createElement('a');
      link.download = `connectpulse-whiteboard-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    });
  }

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height
    };
  }

  function startDrawing(e) {
    isDrawing = true;
    const coords = getCanvasCoords(e);
    lastPos = coords;
  }

  function draw(e) {
    if (!isDrawing) return;

    const currentPos = getCanvasCoords(e);

    const drawData = {
      fromX: lastPos.x,
      fromY: lastPos.y,
      toX: currentPos.x,
      toY: currentPos.y,
      color: currentTool === 'eraser' ? '#ffffff' : currentColor,
      size: currentTool === 'eraser' ? 24 : currentSize
    };

    renderStroke(drawData);

    if (socket) {
      socket.emit('whiteboard-draw', drawData);
    }

    lastPos = currentPos;
  }

  function stopDrawing() {
    isDrawing = false;
  }

  function renderStroke(data) {
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;

    ctx.beginPath();
    ctx.strokeStyle = data.color;
    ctx.lineWidth = data.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.moveTo(data.fromX * w, data.fromY * h);
    ctx.lineTo(data.toX * w, data.toY * h);
    ctx.stroke();
    ctx.closePath();
  }

  function clearCanvasLocal() {
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function setSocket(s) {
    socket = s;
    if (!socket) return;

    socket.on('whiteboard-draw', (data) => {
      renderStroke(data);
    });

    socket.on('whiteboard-clear', () => {
      clearCanvasLocal();
    });
  }

  function loadHistory(history) {
    clearCanvasLocal();
    if (Array.isArray(history)) {
      history.forEach(stroke => renderStroke(stroke));
    }
  }

  return {
    init,
    setSocket,
    loadHistory,
    resizeCanvas
  };
})();

document.addEventListener('DOMContentLoaded', Whiteboard.init);
