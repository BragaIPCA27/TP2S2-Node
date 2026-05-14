(function () {
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  const input = document.getElementById('foto');
  const hiddenInput = document.getElementById('foto_cortada');
  const shell = document.getElementById('cropper-shell');
  const previewCanvas = document.getElementById('crop-preview');
  const zoomInBtn = document.getElementById('zoom-in');
  const zoomOutBtn = document.getElementById('zoom-out');
  const resetBtn = document.getElementById('cropper-reset');

  if (!input || !hiddenInput || !shell || !previewCanvas || !zoomInBtn || !zoomOutBtn || !resetBtn) {
    return;
  }

  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = 600;
  exportCanvas.height = 600;

  let selectedImage = null;
  let zoom = 100;
  let posX = 0;
  let posY = 0;
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let startPosX = 0;
  let startPosY = 0;

  function resetAdjustments() {
    zoom = 100;
    posX = 0;
    posY = 0;
  }

  function calculateFrame(size) {
    const width = selectedImage.naturalWidth || selectedImage.width;
    const height = selectedImage.naturalHeight || selectedImage.height;
    const baseScale = Math.max(size / width, size / height);
    const scale = baseScale * (zoom / 100);
    const drawW = width * scale;
    const drawH = height * scale;

    const limitX = Math.max(0, (drawW - size) / 2);
    const limitY = Math.max(0, (drawH - size) / 2);
    const offsetX = (posX / 100) * limitX;
    const offsetY = (posY / 100) * limitY;

    return {
      dx: (size - drawW) / 2 + offsetX,
      dy: (size - drawH) / 2 + offsetY,
      drawW,
      drawH,
    };
  }

  function drawCanvas(canvas) {
    const context = canvas.getContext('2d');
    if (!context || !selectedImage) return;

    const size = canvas.width;
    const frame = calculateFrame(size);
    context.clearRect(0, 0, size, size);
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, size, size);
    context.drawImage(selectedImage, frame.dx, frame.dy, frame.drawW, frame.drawH);
  }

  function refreshPreview() {
    if (!selectedImage) {
      shell.hidden = true;
      shell.classList.remove('is-visible');
      hiddenInput.value = '';
      return;
    }

    shell.hidden = false;
    shell.classList.add('is-visible');
    shell.style.display = '';
    drawCanvas(previewCanvas);
    drawCanvas(exportCanvas);
    hiddenInput.value = exportCanvas.toDataURL('image/jpeg', 0.92);
  }

  function loadSelectedFile() {
    const file = input.files && input.files.length > 0 ? input.files[0] : null;
    if (!file) {
      selectedImage = null;
      refreshPreview();
      return;
    }

    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      selectedImage = null;
      input.value = '';
      refreshPreview();
      return;
    }

    const reader = new FileReader();
    reader.onload = function () {
      const img = new Image();
      img.onload = function () {
        selectedImage = img;
        resetAdjustments();
        refreshPreview();
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  input.addEventListener('click', function () {
    shell.hidden = true;
    shell.classList.remove('is-visible');
  });

  input.addEventListener('change', loadSelectedFile);

  resetBtn.addEventListener('click', function () {
    if (!selectedImage) return;
    resetAdjustments();
    refreshPreview();
  });

  zoomInBtn.addEventListener('click', function () {
    if (!selectedImage) return;
    zoom = clamp(zoom + 8, 100, 250);
    refreshPreview();
  });

  zoomOutBtn.addEventListener('click', function () {
    if (!selectedImage) return;
    zoom = clamp(zoom - 8, 100, 250);
    refreshPreview();
  });

  previewCanvas.addEventListener('pointerdown', function (event) {
    if (!selectedImage) return;
    dragging = true;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    startPosX = posX;
    startPosY = posY;
    previewCanvas.classList.add('is-dragging');
    try { previewCanvas.setPointerCapture(event.pointerId); } catch (e) {}
  });

  previewCanvas.addEventListener('pointermove', function (event) {
    if (!dragging || !selectedImage) return;
    const rect = previewCanvas.getBoundingClientRect();
    const deltaX = rect.width > 0 ? (event.clientX - dragStartX) / rect.width : 0;
    const deltaY = rect.height > 0 ? (event.clientY - dragStartY) / rect.height : 0;
    posX = Math.round(clamp(startPosX + deltaX * 200, -100, 100));
    posY = Math.round(clamp(startPosY + deltaY * 200, -100, 100));
    refreshPreview();
  });

  function stopDrag() {
    dragging = false;
    previewCanvas.classList.remove('is-dragging');
  }

  previewCanvas.addEventListener('pointerup', stopDrag);
  previewCanvas.addEventListener('pointercancel', stopDrag);
  previewCanvas.addEventListener('pointerleave', function () {
    if (dragging) stopDrag();
  });

  previewCanvas.addEventListener('wheel', function (event) {
    if (!selectedImage) return;
    event.preventDefault();
    zoom = clamp(zoom + (event.deltaY < 0 ? 4 : -4), 100, 250);
    refreshPreview();
  }, { passive: false });

  shell.hidden = true;
  shell.classList.remove('is-visible');
}());
