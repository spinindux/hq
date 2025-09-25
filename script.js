console.log('[IMG-UPLOAD] script chargé');

(() => {
  const CLOUD_NAME = "drtwyazvt";
  const UPLOAD_PRESET = "shiso_test_unsigned";

  const input = document.getElementById('cameraInput');
  const previewArea = document.getElementById('previewArea');
  const thumb = document.getElementById('thumb');
  const fileName = document.getElementById('fileName');
  const fileMeta = document.getElementById('fileMeta');
  const cameraBtn = document.getElementById('cameraBtn');
  const uploadBtn = document.getElementById('uploadBtn');
  const saveBtn = document.getElementById('saveBtn');

  const modal = document.getElementById('imageModal');
  const modalImage = document.getElementById('modalImage');
  const closeModal = document.getElementById('closeModal');
  const shareBtn = document.getElementById('shareBtn');

  let selectedFile = null;
  let selectedFileURL = null; // URL stable pour le modal
  let clearBtn = null;

  function debug(...args){ console.log('[IMG-UPLOAD]', ...args); }

  function showImage(url, name = "Photo", meta = "Sélectionnée") {
    if(selectedFileURL) URL.revokeObjectURL(selectedFileURL);
    selectedFileURL = url; 
    thumb.innerHTML = `<img src="${url}" alt="${name}">`;
    fileName.textContent = name;
    fileMeta.textContent = meta;
    previewArea.hidden = false;

    if (!clearBtn) {
      clearBtn = document.createElement("button");
      clearBtn.textContent = "🗑️ Effacer la photo";
      clearBtn.className = "btn secondary";
      clearBtn.style.marginLeft = "auto";
      clearBtn.addEventListener("click", () => {
        selectedFile = null;
        if(selectedFileURL) URL.revokeObjectURL(selectedFileURL);
        selectedFileURL = null;
        previewArea.hidden = true;
        thumb.innerHTML = `<span style="color:var(--muted);font-size:12px">Aperçu</span>`;
        fileName.textContent = "Aucune sélection";
        fileMeta.textContent = "";
        input.value = "";
        clearBtn.remove();
        clearBtn = null;
      });
      previewArea.appendChild(clearBtn);
    }
  }

  async function applyLogoToFile(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        const logo = new Image();
        logo.onload = () => {
          const logoWidth = canvas.width * 0.7;
          const logoHeight = logo.height * (logoWidth / logo.width);
          const x = (canvas.width - logoWidth) / 2;
          const y = canvas.height - logoHeight - 150;
          ctx.drawImage(logo, x, y, logoWidth, logoHeight);

          canvas.toBlob(blob => resolve(blob));
        };
        logo.onerror = reject;
        logo.src = "filtre.png";
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }

  async function processFiles(files) {
    if (!files || files.length === 0) return false;
    const file = files[0];
    selectedFile = file;
    debug('processFiles ->', { name: file.name, size: file.size, type: file.type });

    try {
      const blob = await applyLogoToFile(file);
      const url = URL.createObjectURL(blob);
      showImage(url, file.name, Math.round(file.size / 1024) + ' KB • avec logo');
      return true;
    } catch (err) {
      console.error("Erreur aperçu avec logo :", err);
      return false;
    }
  }

  input.addEventListener('change', (evt) => processFiles(evt.target.files));
  cameraBtn.addEventListener('click', (e) => { e.preventDefault(); input.click(); });

  // --- Modal ---
  thumb.addEventListener('click', () => {
    if (selectedFileURL) {
      modalImage.src = selectedFileURL;
      modal.hidden = false;
    }
  });
  closeModal.addEventListener('click', () => modal.hidden = true);

  // --- Partage ---
  shareBtn.addEventListener('click', async () => {
    if (!selectedFileURL) {
      alert("Aucune photo à partager !");
      return;
    }

    try {
      const response = await fetch(selectedFileURL);
      const blob = await response.blob();
      const file = new File([blob], "photo_logo.png", { type: blob.type });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "Ma photo Shiso Burger 🍔",
          text: "Voici ma photo avec filtre Shiso Burger",
          files: [file]
        });
      } else {
        const a = document.createElement('a');
        a.href = selectedFileURL;
        a.download = 'photo_logo.png';
        a.click();
        alert("Partage non supporté. La photo a été téléchargée.");
      }
    } catch (err) {
      console.error("Erreur partage :", err);
      alert("Impossible de partager la photo.");
    }
  });

  // --- Enregistrer ---
  saveBtn.addEventListener('click', async () => {
    if (!selectedFile) { alert("Sélectionne d'abord une photo !"); return; }
    try {
      const blob = await applyLogoToFile(selectedFile);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'photo_logo.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      alert("Photo enregistrée avec logo !");
    } catch(err){
      console.error(err);
      alert("Erreur lors de l'application du logo !");
    }
  });

  // --- Upload ---
  uploadBtn.addEventListener('click', async () => {
    if (!selectedFile) { alert("Sélectionne d'abord une photo !"); return; }

    uploadBtn.disabled = true;
    uploadBtn.textContent = "Uploading... ⏳";

    try {
      const blob = await applyLogoToFile(selectedFile);
      const formData = new FormData();
      formData.append('file', blob, 'photo_logo.png');
      formData.append('upload_preset', UPLOAD_PRESET);

      const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/upload`, {
        method: 'POST',
        body: formData
      });

      if (!res.ok) {
        const txt = await res.text().catch(()=>null);
        throw new Error("Erreur Cloudinary: " + res.status + " " + res.statusText + (txt?(" -> "+txt):""));
      }
      const data = await res.json();
      const imageUrl = data.secure_url || data.url;
      alert(`Photo envoyée au restaurant :\n${imageUrl}`);
      uploadBtn.textContent = "✅ Photo Envoyée !";
      setTimeout(() => { uploadBtn.textContent = "⬆️ Envoyer au restaurant"; }, 1000);

      selectedFile = null;
      if(selectedFileURL) URL.revokeObjectURL(selectedFileURL);
      selectedFileURL = null;
      input.value = "";
      previewArea.hidden = true;
      thumb.innerHTML = `<span style="color:var(--muted);font-size:12px">Aperçu</span>`;
      if(clearBtn) { clearBtn.remove(); clearBtn = null; }
    } catch(err){
      console.error(err);
      alert("Erreur lors de l'application du logo ou upload !");
      uploadBtn.textContent = "Réessayer";
    } finally {
      uploadBtn.disabled = false;
    }
  });

})();