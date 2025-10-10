// ----------------- User Login -----------------
let userName = localStorage.getItem("userName");

const loginContainer = document.getElementById("loginContainer");
const loginInput = document.getElementById("loginInput");
const loginButton = document.getElementById("loginButton");
const appContainer = document.getElementById("appContainer");
const userDisplay = document.getElementById("userDisplay");
const logoutButton = document.getElementById("logoutButton");

function showLogin() {
  loginContainer.style.display = "block";
  appContainer.style.display = "none";
}

function showApp() {
  loginContainer.style.display = "none";
  appContainer.style.display = "block";
  userDisplay.textContent = `👤 ${userName}`;
  logoutButton.style.display = "none";
}

if (!userName) {
  showLogin();
} else {
  showApp();
  loadGallery();
}

// Handle login
loginButton.addEventListener("click", () => {
  const enteredName = loginInput.value.trim();
  if (!enteredName) return alert("Please enter your name.");
  localStorage.setItem("userName", enteredName);
  userName = enteredName;
  showApp();
  loadGallery();
});

// Hidden logout functionality
userDisplay.addEventListener("click", () => {
  logoutButton.style.display = logoutButton.style.display === "none" ? "inline-block" : "none";
});

document.addEventListener("keydown", (e) => {
  if (e.shiftKey && e.key.toLowerCase() === "l") logoutButton.style.display = "inline-block";
});

logoutButton.addEventListener("click", () => {
  localStorage.removeItem("userName");
  userName = null;
  logoutButton.style.display = "none";
  showLogin();
});

// ----------------- Main App Variables -----------------
const gallery = document.getElementById("gallery");
const uploadForm = document.getElementById("uploadForm");
let fileInput = document.getElementById("fileInput");
const deleteSelectedBtn = document.getElementById("deleteSelected");
const downloadSelectedBtn = document.getElementById("downloadSelected");
const selectAllBtn = document.getElementById("selectAll");
const deselectAllBtn = document.getElementById("deselectAll");
const uploaderFiltersDiv = document.getElementById("uploaderFilters");
const toggleFiltersBtn = document.getElementById("toggleFilters");
let currentFilter = "All";

// ----------------- Upload Indicator -----------------
const uploadIndicator = document.getElementById("uploadIndicator");
const uploadCount = document.getElementById("uploadCount");

function showUploadIndicator() { uploadIndicator.style.display = "block"; }
function hideUploadIndicator() { uploadIndicator.style.display = "none"; }

// ----------------- Load Gallery -----------------
async function loadGallery() {
  const res = await fetch("/files");
  const files = await res.json();
  gallery.innerHTML = "";
  const uploaderSet = new Set();

  files.sort((a, b) => new Date(b.datetime) - new Date(a.datetime));

  files.forEach(({ url, name, uploader, datetime }) => {
    if (uploader) uploaderSet.add(uploader);
    if (currentFilter !== "All" && uploader !== currentFilter) return;

    const container = document.createElement("div");
    container.className = "file-container";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "file-checkbox";
    checkbox.dataset.filename = name;
    container.appendChild(checkbox);

    let media;
    if (url.match(/\.(mp4|webm|ogg)$/i)) {
      media = document.createElement("video");
      media.src = url;
      media.controls = true;
    } else {
      media = document.createElement("img");
      media.src = url;
      media.alt = name;
      media.loading = "lazy";
    }

    const tag = document.createElement("div");
    tag.className = "tag";
    const dtFormatted = datetime ? new Date(datetime).toLocaleString() : "";
    tag.textContent = `Uploaded by ${uploader}${dtFormatted ? ` (${dtFormatted})` : ""}`;

    const delBtn = document.createElement("button");
    delBtn.className = "btn delete";
    delBtn.textContent = "Delete";
    if (userName !== "Danny Lopes") {
      delBtn.style.display = "none";
      deleteSelectedBtn.style.display = "none";
    }
    delBtn.onclick = async () => {
      await fetch(`/delete?file=${encodeURIComponent(name)}`, { method: "DELETE" });
      loadGallery();
    };

    const dlBtn = document.createElement("button");
    dlBtn.className = "btn download";
    dlBtn.textContent = "⬇";
    dlBtn.onclick = () => {
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    const actions = document.createElement("div");
    const br = document.createElement("br");
    actions.className = "file-actions";
    actions.append(tag, br, dlBtn, delBtn);

    container.append(media, actions);
    gallery.appendChild(container);
  });

  renderUploaderFilters(uploaderSet);
}

// ----------------- Render Uploader Filters -----------------
function renderUploaderFilters(uploaderSet) {
  uploaderFiltersDiv.innerHTML = "";

  const allBtn = document.createElement("button");
  allBtn.textContent = "All";
  allBtn.className = "btn filter-btn" + (currentFilter === "All" ? " active" : "");
  allBtn.onclick = () => { currentFilter = "All"; loadGallery(); };
  uploaderFiltersDiv.appendChild(allBtn);

  uploaderSet.forEach(name => {
    const btn = document.createElement("button");
    btn.textContent = name;
    btn.className = "btn filter-btn" + (currentFilter === name ? " active" : "");
    btn.onclick = () => { currentFilter = name; loadGallery(); };
    uploaderFiltersDiv.appendChild(btn);
  });
}

// ----------------- Upload Handler With Cancel -----------------
// Simplified snippet for the upload handler
const activeUploads = [];

uploadForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const files = fileInput.files;
  if (!files.length) return alert("Select at least one file.");

  let completedUploads = 0;
  const totalUploads = files.length;

  showUploadIndicator();
  uploadCount.textContent = `${completedUploads} of ${totalUploads}`;

  Array.from(files).forEach(file => {
    const formData = new FormData();
    formData.append("anyfile", file);
    formData.append("uploader", userName);

    const container = document.createElement("div");
    container.className = "file-container";

    const preview = document.createElement(file.type.startsWith("video/") ? "video" : "img");
    preview.src = URL.createObjectURL(file);
    if (file.type.startsWith("video/")) preview.controls = true;

    const tag = document.createElement("div");
    tag.className = "tag";
    tag.textContent = `Uploading: ${file.name}`;

    const progressCircle = document.createElement("div");
    progressCircle.className = "progress-circle";
    progressCircle.textContent = "0%";

    const cancelBtn = document.createElement("button");
    cancelBtn.className = "btn cancel";
    cancelBtn.textContent = "Cancel";

    container.append(preview, tag, progressCircle, cancelBtn);
    gallery.prepend(container);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/upload");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        progressCircle.textContent = `${percent}%`;
      }
    };

    xhr.onload = () => {
      progressCircle.remove();
      cancelBtn.remove();
      completedUploads++;
      uploadCount.textContent = `${completedUploads} of ${totalUploads}`;
      activeUploads.splice(activeUploads.indexOf(uploadObj), 1);

      if (completedUploads >= totalUploads) {
        hideUploadIndicator();
        loadGallery();
        uploadForm.reset();
        const newInput = fileInput.cloneNode();
        fileInput.parentNode.replaceChild(newInput, fileInput);
        fileInput = newInput;
      }
    };

    xhr.onerror = () => {
      progressCircle.textContent = "Error";
      completedUploads++;
      uploadCount.textContent = `${completedUploads} of ${totalUploads} (error)`;
      activeUploads.splice(activeUploads.indexOf(uploadObj), 1);
      if (completedUploads >= totalUploads) hideUploadIndicator();
    };

    const uploadObj = { xhr, container, file };
    activeUploads.push(uploadObj);

    cancelBtn.onclick = () => {
      xhr.abort();
      container.remove();
      activeUploads.splice(activeUploads.indexOf(uploadObj), 1);

      completedUploads++;
      uploadCount.textContent = `${completedUploads} of ${totalUploads}`;

      if (completedUploads >= totalUploads) {
        hideUploadIndicator();
        uploadForm.reset();
        const newInput = fileInput.cloneNode();
        fileInput.parentNode.replaceChild(newInput, fileInput);
        fileInput = newInput;
      }
    };

    xhr.send(formData);
  });
});


// ----------------- File Modal -----------------
const modal = document.createElement("div");
modal.style.position = "fixed";
modal.style.top = 0;
modal.style.left = 0;
modal.style.width = "100%";
modal.style.height = "100%";
modal.style.background = "rgba(0,0,0,0.8)";
modal.style.display = "none";
modal.style.alignItems = "center";
modal.style.justifyContent = "center";
modal.style.zIndex = 1000;
modal.onclick = () => (modal.style.display = "none");

const modalImg = document.createElement("img");
modalImg.style.maxWidth = "90%";
modalImg.style.maxHeight = "90%";
modal.appendChild(modalImg);
document.body.appendChild(modal);

gallery.addEventListener("click", (e) => {
  if (e.target.tagName === "IMG") {
    modalImg.src = e.target.src;
    modal.style.display = "flex";
  }
});

// ----------------- Bulk Actions -----------------
deleteSelectedBtn.onclick = async () => {
  const checkedFiles = [...document.querySelectorAll(".file-checkbox:checked")];
  for (const cb of checkedFiles) {
    const filename = cb.dataset.filename;
    await fetch(`/delete?file=${encodeURIComponent(filename)}`, { method: "DELETE" });
  }
  loadGallery();
};

downloadSelectedBtn.onclick = () => {
  const checkedFiles = [...document.querySelectorAll(".file-checkbox:checked")];
  checkedFiles.forEach(cb => {
    const filename = cb.dataset.filename;
    const link = document.createElement("a");
    link.href = `/uploads/${filename}`;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });
};

// ----------------- Select/Deselect -----------------
deselectAllBtn.onclick = () => {
  document.querySelectorAll("input[type='checkbox']").forEach(cb => cb.checked = false);
  deselectAllBtn.style.display = "none";
  selectAllBtn.style.display = "unset";
};

selectAllBtn.onclick = () => {
  document.querySelectorAll("input[type='checkbox']").forEach(cb => cb.checked = true);
  deselectAllBtn.style.display = "unset";
  selectAllBtn.style.display = "none";
};

deselectAllBtn.style.display = "none";

// ----------------- Toggle Filters -----------------
toggleFiltersBtn.addEventListener("click", () => {
  const isHidden = uploaderFiltersDiv.style.display === "none";
  uploaderFiltersDiv.style.display = isHidden ? "flex" : "none";
  toggleFiltersBtn.textContent = isHidden ? "Hide Filters ▲" : "Show Filters ▼";
});
