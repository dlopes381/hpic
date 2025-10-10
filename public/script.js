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
  logoutButton.style.display = "none"; // hidden by default
}

if (!userName) {
  showLogin();
} else {
  showApp();
  loadGallery();
}

// Handle login button click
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
  // toggle logout visibility
  logoutButton.style.display = logoutButton.style.display === "none" ? "inline-block" : "none";
});

// Also allow keyboard shortcut: Shift + L
document.addEventListener("keydown", (e) => {
  if (e.shiftKey && e.key.toLowerCase() === "l") {
    logoutButton.style.display = "inline-block";
  }
});

// Logout click handler
logoutButton.addEventListener("click", () => {
  localStorage.removeItem("userName");
  userName = null;
  logoutButton.style.display = "none";
  showLogin();
});

// ------------------- Main App Logic --------------------

const gallery = document.getElementById("gallery");
const uploadForm = document.getElementById("uploadForm");
const fileInput = document.getElementById("fileInput");
const deleteSelectedBtn = document.getElementById("deleteSelected");
const downloadSelectedBtn = document.getElementById("downloadSelected");
const selectAllBtn = document.getElementById("selectAll");
const deselectAllBtn = document.getElementById("deselectAll");
const uploaderFilters = document.getElementById("uploaderFilters");
const toggleFiltersBtn = document.getElementById("toggleFilters");
const uploaderFiltersDiv = document.getElementById("uploaderFilters");
let currentFilter = "All";

// Load gallery from server
async function loadGallery() {
  const res = await fetch("/files");
  const files = await res.json();
  gallery.innerHTML = "";
  const uploaderSet = new Set();

  // Sort newest first
  files.sort((a, b) => new Date(b.datetime) - new Date(a.datetime));

  // Build gallery
  files.forEach(({ url, name, uploader, datetime }) => {
    if (uploader) uploaderSet.add(uploader);

    // Filter logic
    if (currentFilter !== "All" && uploader !== currentFilter) return;

    const container = document.createElement("div");
    container.className = "file-container";

    // Checkbox
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "file-checkbox";
    checkbox.dataset.filename = name;
    container.appendChild(checkbox);

    // Media element
    const media = url.match(/\.(mp4|webm|ogg)$/i)
      ? Object.assign(document.createElement("video"), { src: url, controls: true })
      : Object.assign(document.createElement("img"), { src: url });

    // Tag
    const tag = document.createElement("div");
    tag.className = "tag";
    const dtFormatted = datetime ? new Date(datetime).toLocaleString() : "";
    tag.textContent = `Uploaded by ${uploader}${dtFormatted ? ` (${dtFormatted})` : ""}`;

    // Delete button (only Danny Lopes)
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

    deselectAllBtn.onclick = () => {
      const checkboxes = document.querySelectorAll("input[type='checkbox']");
      checkboxes.forEach((e) => {
        e.checked = false;
        deselectAllBtn.style.display = "none";
        selectAllBtn.style.display = "unset";
      });
    };

    selectAllBtn.onclick = () => {
      const checkboxes = document.querySelectorAll("input[type='checkbox']");
      checkboxes.forEach((e) => {
        e.checked = true;
        deselectAllBtn.style.display = "unset";
        selectAllBtn.style.display = "none";
      });
    };

    deselectAllBtn.style.display = "none";

    // Download button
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

    // File actions container
    const actions = document.createElement("div");
    const br = document.createElement("br");
    actions.className = "file-actions";
    actions.append(tag, br, dlBtn, delBtn);

    container.append(media, actions);
    gallery.appendChild(container);
  });

  renderUploaderFilters(uploaderSet);
}

// Render dynamic uploader filter buttons
function renderUploaderFilters(uploaderSet) {
  uploaderFiltersDiv.innerHTML = "";

  // "All" button
  const allBtn = document.createElement("button");
  allBtn.textContent = "All";
  allBtn.className = "btn filter-btn" + (currentFilter === "All" ? " active" : "");
  allBtn.onclick = () => { currentFilter = "All"; loadGallery(); };
  uploaderFiltersDiv.appendChild(allBtn);

  // Buttons for each uploader
  uploaderSet.forEach(name => {
    const btn = document.createElement("button");
    btn.textContent = name;
    btn.className = "btn filter-btn" + (currentFilter === name ? " active" : "");
    btn.onclick = () => { currentFilter = name; loadGallery(); };
    uploaderFiltersDiv.appendChild(btn);
  });
}

// Upload with progress
uploadForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const files = fileInput.files;
  if (!files.length) return alert("Select at least one file.");

  for (const file of files) {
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
    tag.textContent = `Uploaded by ${userName}`;

    const progressCircle = document.createElement("div");
    progressCircle.className = "progress-circle";
    progressCircle.textContent = "0%";

    container.append(preview, tag, progressCircle);
    gallery.prepend(container);

    await new Promise((resolve, reject) => {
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
        loadGallery();
        resolve();
      };
      xhr.onerror = reject;
      xhr.send(formData);
    });
  }

  fileInput.value = "";
});

// Modal for image preview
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

// Click image to expand in modal
gallery.addEventListener("click", (e) => {
  if (e.target.tagName === "IMG") {
    modalImg.src = e.target.src;
    modal.style.display = "flex";
  }
});

// Bulk delete selected files
deleteSelectedBtn.onclick = async () => {
  const checkedFiles = [...document.querySelectorAll(".file-checkbox:checked")];
  for (const cb of checkedFiles) {
    const filename = cb.dataset.filename;
    await fetch(`/delete?file=${encodeURIComponent(filename)}`, { method: "DELETE" });
  }
  loadGallery();
};

// Bulk download selected files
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

// Toggle uploader filters visibility
toggleFiltersBtn.addEventListener("click", () => {
  const isHidden = uploaderFiltersDiv.style.display === "none";
  uploaderFiltersDiv.style.display = isHidden ? "flex" : "none";
  toggleFiltersBtn.textContent = isHidden ? "Hide Filters ▲" : "Show Filters ▼";
});
