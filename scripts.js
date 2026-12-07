// gtag 配置
window.dataLayer = window.dataLayer || [];
function gtag() {
  dataLayer.push(arguments);
}
gtag("js", new Date());
gtag("config", "G-H9XFCMDPNS");


// 搜索功能
function searchTable() {
  const inputEl = document.getElementById("searchInput");
  if (!inputEl) return;
  const input = inputEl.value.toLowerCase();
  const tables = ["leaderboard-body-story", "leaderboard-body-medical"];

  tables.forEach(tableId => {
    const rows = document.querySelectorAll(`#${tableId} tr`);
    rows.forEach(row => {
      const text = row.innerText.toLowerCase();
      row.style.display = text.includes(input) ? "" : "none";
    });
  });

  updateAllTableScrollStates();
}

// 列显隐
function toggleColumn(colIndex, show) {
  const tableIds = ["leaderboard-table-story", "leaderboard-table-medical"];

  tableIds.forEach(tableId => {
    const table = document.getElementById(tableId);
    if (!table) return;

    table.querySelectorAll("thead tr").forEach(tr => {
      const cell = tr.cells[colIndex];
      if (cell) cell.style.display = show ? "" : "none";
    });

    table.querySelectorAll("tbody tr").forEach(tr => {
      const cell = tr.cells[colIndex];
      if (cell) cell.style.display = show ? "" : "none";
    });
  });
}


function applyInitialColumnVisibility() {
  document.querySelectorAll(".custom-checkbox").forEach(checkbox => {
    const col = parseInt(checkbox.dataset.col);
    toggleColumn(col, checkbox.checked);
  });
}

// 过滤模型
function applyModelFilters() {
  const openSourceYes = document.getElementById("open-source-yes");
  const proprietaryYes = document.getElementById("proprietary-yes");
  const reasoningYes = document.getElementById("reasoning-yes");
  const vanillaYes = document.getElementById("vanilla-yes");

  if (!openSourceYes || !proprietaryYes || !reasoningYes || !vanillaYes) {
    return;
  }

  const tableIds = ["leaderboard-body-story", "leaderboard-body-medical"];
  const openSourceFilters = [];
  const reasoningFilters = [];

  if (openSourceYes.checked) {
    openSourceFilters.push("open-source");
  }
  if (proprietaryYes.checked) {
    openSourceFilters.push("proprietary");
  }

  if (reasoningYes.checked) {
    reasoningFilters.push("reasoning");
  }
  if (vanillaYes.checked) {
    reasoningFilters.push("non-reasoning");
  }

  tableIds.forEach(tableId => {
    const rows = document.querySelectorAll(`#${tableId} tr`);
    rows.forEach(row => {
      const cells = row.querySelectorAll("td");
      const openSourceText = cells[cells.length - 3]?.innerText.trim().toLowerCase();
      const reasoningText = cells[cells.length - 2]?.innerText.trim().toLowerCase();

      const openMatch = openSourceFilters.includes(openSourceText);
      const reasoningMatch = reasoningFilters.includes(reasoningText);

      row.style.display = (openMatch && reasoningMatch) ? "" : "none";
    });
  });

  updateAllTableScrollStates();
}


// 存储每个表格的原始顺序
let originalOrderMap = {};
let currentSortState = {};  // 记录每张表的当前排序状态
const columnOrder = [
  "Model", "Rank", "Average", "Date",
  "Fact_ACC", "Fact_ROUGE_L",
  "Reason_ACC", "Reason_ROUGE_L",
  "Summarize_ACC", "Summarize_Cov",
  "Creative_ACC", "Creative_FS", "Creative_Cov",
  "Link"
];


function loadCSVData(csvFile, tableId, tbodyId) {
  Papa.parse(csvFile, {
    download: true,
    header: true,
    complete: function (results) {
      const data = results.data;
      const tbody = document.getElementById(tbodyId);
      const table = document.getElementById(tableId);

      let originalRows = [];

      data.forEach(row => {
        if (!row || Object.values(row).every(v => v === undefined || v === null || v === "")) {
            return;
        }
        const tr = document.createElement("tr");

        columnOrder.forEach(col => {
          const td = document.createElement("td");
          if (col === "Link") {
            td.innerHTML = `<p style="text-align: center;"><a href="${row[col]}" target="_blank">🔗</a></p>`;
          } else {
            td.innerHTML = `<p class="number">${row[col]}</p>`;
          }
          tr.appendChild(td);
        });

        originalRows.push(tr.cloneNode(true));
        tbody.appendChild(tr);
      });

      originalOrderMap[tbodyId] = originalRows;
      currentSortState[tableId] = { column: null, direction: "none" };

      attachSortEvents(tableId, tbodyId);
      const frame = getTableFrameByTableId(tableId);
      if (frame) {
        initTableScrollControls(frame);
        requestAnimationFrame(() => updateTableScrollState(frame));
      }
    }
  });
}

function getTableFrameByTableId(tableId) {
  return document.querySelector(`.table-frame[data-table-id="${tableId}"]`);
}

function updateTableScrollState(frameEl) {
  if (!frameEl) return;

  const scrollEl = frameEl.querySelector(".table-scroll");
  const tableEl = frameEl.querySelector("table");
  const tbody = tableEl?.tBodies[0];
  const thead = tableEl?.tHead;
  if (!scrollEl || !tbody) return;

  const tabContent = frameEl.closest(".tabcontent");
  const metaEl = tabContent?.querySelector(".table-meta");
  const statusEl = frameEl.querySelector(".table-scroll-status");
  const hintBtn = frameEl.querySelector(".table-scroll-hint");
  const hintIcon = frameEl.querySelector(".table-scroll-hint-icon");
  const expandBtn = frameEl.querySelector(".table-expand-btn");
  const expandLabel = frameEl.querySelector(".table-expand-label");

  const visibleRows = Array.from(tbody.querySelectorAll("tr")).filter(
    tr => tr.style.display !== "none"
  );
  const totalRows = visibleRows.length;

  if (metaEl) {
    metaEl.textContent = totalRows > 0
      ? `${totalRows} models · Click headers to sort`
      : "";
  }

  const isExpanded = frameEl.classList.contains("is-expanded");
  const hasYScroll = !isExpanded && scrollEl.scrollHeight - scrollEl.clientHeight > 2;
  const hasXScroll = scrollEl.scrollWidth - scrollEl.clientWidth > 2;
  const remainingBottom = scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight;
  const hasMoreBelow = hasYScroll && remainingBottom > 2;

  frameEl.classList.toggle("is-overflowing", hasYScroll);
  frameEl.classList.toggle("has-y-scroll", hasYScroll);
  frameEl.classList.toggle("has-x-scroll", hasXScroll);
  frameEl.classList.toggle("has-more-below", hasMoreBelow);

  if (statusEl && hintBtn && hintIcon) {
    if (totalRows === 0) {
      statusEl.textContent = "No matching models";
      hintIcon.className = "fa-solid fa-circle-info table-scroll-hint-icon";
      hintBtn.disabled = true;
      hintBtn.removeAttribute("title");
    } else if (isExpanded || !hasYScroll) {
      statusEl.textContent = `Showing all ${totalRows} models`;
      hintIcon.className = "fa-solid fa-circle-check table-scroll-hint-icon";
      hintBtn.disabled = true;
      hintBtn.removeAttribute("title");
    } else {
      const scrollRect = scrollEl.getBoundingClientRect();
      const headerHeight = thead ? thead.getBoundingClientRect().height : 0;
      const visibleTop = scrollRect.top + headerHeight;
      const visibleBottom = scrollRect.bottom - (hasXScroll ? 10 : 0);

      let firstVisible = 0;
      let lastVisible = 0;

      for (let i = 0; i < totalRows; i++) {
        const rect = visibleRows[i].getBoundingClientRect();
        if (firstVisible === 0 && rect.bottom > visibleTop + 8) {
          firstVisible = i + 1;
        }
        if (rect.bottom <= visibleBottom + 8) {
          lastVisible = i + 1;
        }
      }

      if (firstVisible === 0) firstVisible = 1;
      if (!hasMoreBelow) {
        lastVisible = totalRows;
      } else if (lastVisible < firstVisible) {
        lastVisible = firstVisible;
      }

      if (hasMoreBelow) {
        const moreCount = Math.max(1, totalRows - lastVisible);
        statusEl.textContent = `Showing ${firstVisible}–${lastVisible} of ${totalRows} models · ${moreCount} more below (scroll down)`;
        hintIcon.className = "fa-solid fa-angles-down table-scroll-hint-icon";
        hintBtn.disabled = false;
        hintBtn.title = "Click to scroll down";
      } else {
        statusEl.textContent = `Showing ${firstVisible}–${totalRows} of ${totalRows} models · Reached end`;
        hintIcon.className = "fa-solid fa-circle-check table-scroll-hint-icon";
        hintBtn.disabled = true;
        hintBtn.removeAttribute("title");
      }
    }
  }

  if (expandBtn && expandLabel) {
    if (isExpanded) {
      expandLabel.textContent = "Collapse view";
      expandBtn.setAttribute("aria-expanded", "true");
    } else {
      expandLabel.textContent = `Show all ${totalRows} models`;
      expandBtn.setAttribute("aria-expanded", "false");
    }
  }
}

function updateAllTableScrollStates() {
  document.querySelectorAll(".table-frame").forEach(frame => {
    requestAnimationFrame(() => updateTableScrollState(frame));
  });
}

function initTableScrollControls(frameEl) {
  if (!frameEl || frameEl.dataset.scrollBound === "true") return;
  frameEl.dataset.scrollBound = "true";

  const scrollEl = frameEl.querySelector(".table-scroll");
  const hintBtn = frameEl.querySelector(".table-scroll-hint");
  const expandBtn = frameEl.querySelector(".table-expand-btn");

  if (scrollEl) {
    let rafPending = false;
    scrollEl.addEventListener("scroll", () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        updateTableScrollState(frameEl);
      });
    }, { passive: true });
  }

  if (hintBtn && scrollEl) {
    hintBtn.addEventListener("click", () => {
      if (!frameEl.classList.contains("has-more-below") || frameEl.classList.contains("is-expanded")) {
        return;
      }
      const step = Math.max(220, Math.round(scrollEl.clientHeight * 0.72));
      scrollEl.scrollBy({ top: step, behavior: "smooth" });
    });
  }

  if (expandBtn) {
    expandBtn.addEventListener("click", () => {
      const willExpand = !frameEl.classList.contains("is-expanded");
      frameEl.classList.toggle("is-expanded", willExpand);

      if (!willExpand) {
        const tabContent = frameEl.closest(".tabcontent");
        if (tabContent && tabContent.getBoundingClientRect().top < 0) {
          tabContent.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }

      requestAnimationFrame(() => updateTableScrollState(frameEl));
    });
  }
}

function attachSortEvents(tableId, tbodyId) {
  const table = document.getElementById(tableId);
  const headers = table.querySelectorAll("thead th[data-sort]");

  headers.forEach(header => {
    const colIndex = parseInt(header.getAttribute("data-col"));
    if (isNaN(colIndex)) return;

    header.style.cursor = "pointer";
    header.addEventListener("click", () => sortTable(colIndex, header, tableId, tbodyId));
  });
}

function sortTable(columnIndex, headerEl, tableId, tbodyId) {
  const table = document.getElementById(tableId);
  const tbody = document.getElementById(tbodyId);
  if (!table || !tbody) return;

  const rows = Array.from(tbody.querySelectorAll("tr"));

  let sortState = currentSortState[tableId] || { column: null, direction: "none" };

  // 重置所有箭头
  table.querySelectorAll("th").forEach(th => {
    th.setAttribute("data-sort", "none");
    const arrow = th.querySelector(".arrow");
    if (arrow) arrow.textContent = "↕";
  });

  // 决定新的排序状态
  let newState;
  if (sortState.column === columnIndex) {
    newState = sortState.direction === "desc" ? "asc" : (sortState.direction === "asc" ? "none" : "desc");
  } else {
    newState = "desc";
  }

  currentSortState[tableId] = {
    column: columnIndex,
    direction: newState
  };

  headerEl.setAttribute("data-sort", newState);
  const arrow = headerEl.querySelector(".arrow");
  if (arrow) {
    arrow.textContent = newState === "asc" ? "↑" : newState === "desc" ? "↓" : "↕";
  }

  if (newState === "none") {
    tbody.innerHTML = "";
    if (originalOrderMap[tbodyId]) {
      originalOrderMap[tbodyId].forEach(row => tbody.appendChild(row.cloneNode(true)));
    }
    const frame = getTableFrameByTableId(tableId);
    if (frame) requestAnimationFrame(() => updateTableScrollState(frame));
    return;
  }

  rows.sort((a, b) => {
    let valA = a.children[columnIndex]?.querySelector("p")?.innerText.trim() || "";
    let valB = b.children[columnIndex]?.querySelector("p")?.innerText.trim() || "";

    const dateRegex = /^\d{4}-\d{2}$/;
    const isDate = dateRegex.test(valA) && dateRegex.test(valB);

    if (isDate) {
      return newState === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }

    const numA = parseFloat(valA);
    const numB = parseFloat(valB);

    const isNumeric = !isNaN(numA) && !isNaN(numB);
    if (isNumeric) {
      return newState === "asc" ? numA - numB : numB - numA;
    }

    return newState === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
  });

  tbody.innerHTML = "";
  rows.forEach(row => tbody.appendChild(row));

  const frame = getTableFrameByTableId(tableId);
  if (frame) requestAnimationFrame(() => updateTableScrollState(frame));
}


// slider 功能
document.addEventListener("DOMContentLoaded", function () {
  const slides = document.querySelectorAll(".slider-item");
  let current = 0;

  function showSlide(index) {
    slides.forEach((slide, i) => {
      slide.classList.toggle("active", i === index);
    });
  }

  document.getElementById("prev_btn").addEventListener("click", () => {
    current = (current - 1 + slides.length) % slides.length;
    showSlide(current);
  });

  document.getElementById("next_btn").addEventListener("click", () => {
    current = (current + 1) % slides.length;
    showSlide(current);
  });

  showSlide(current);
});

// 初始化事件
document.addEventListener("DOMContentLoaded", () => {
  applyInitialColumnVisibility();
  document.querySelectorAll(".custom-checkbox").forEach(checkbox => {
    checkbox.addEventListener("change", () => {
      const col = parseInt(checkbox.dataset.col);
      toggleColumn(col, checkbox.checked);
    });
  });

  const filterCheckboxes = document.querySelectorAll(
    "#open-source-yes, #proprietary-yes, #reasoning-yes, #vanilla-yes"
  );
  filterCheckboxes.forEach(cb => cb.addEventListener("change", applyModelFilters));
  applyModelFilters();
});

// ✅ 页面加载后分别加载两个 leaderboard
document.addEventListener("DOMContentLoaded", () => {
  loadCSVData("story_data.csv", "leaderboard-table-story", "leaderboard-body-story");
  loadCSVData("medical_data.csv", "leaderboard-table-medical", "leaderboard-body-medical");

  let resizeRaf = false;
  window.addEventListener("resize", () => {
    if (resizeRaf) return;
    resizeRaf = true;
    requestAnimationFrame(() => {
      resizeRaf = false;
      updateAllTableScrollStates();
    });
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => updateAllTableScrollStates());
  }
});

function openLeaderboard(leaderboard, updateHash = true) {
  const allBoards = ["story", "medical"]; // 所有可能的 leaderboard ID
  allBoards.forEach((id) => {
    document.getElementById(`leaderboard-${id}`).style.display = "none";
  });

  // 支持一次性显示多个（传入逗号分隔字符串）
  const targets = leaderboard.split(',');
  targets.forEach((id) => {
    const el = document.getElementById(`leaderboard-${id.trim().toLowerCase()}`);
    if (el) el.style.display = "block";
  });

  var tablinks = document.getElementsByClassName("tablinks");
  for (var i = 0; i < tablinks.length; i++) {
    tablinks[i].classList.remove("active");
  }

  targets.forEach((id) => {
    const link = document.querySelector(`[data-leaderboard="${id.trim()}"]`);
    if (link) link.classList.add("active");
  });

  if (updateHash) {
    window.location.hash = leaderboard.toLowerCase();
  }

  updateAllTableScrollStates();
  // toggleSelectedRow();
}


function openSection(leaderboard) {
  var tabcontent = document.getElementsByClassName("tabcontent");
  for (var i = 0; i < tabcontent.length; i++) {
    tabcontent[i].style.display = "none";
  }

  var tablinks = document.getElementsByClassName("sectionlinks");
  for (var i = 0; i < tablinks.length; i++) {
    tablinks[i].classList.remove("active");
  }

  document.getElementById(`sections-${leaderboard}`).style.display = "block";
  document.querySelector(`[data-sections="${leaderboard}"]`).classList.add("active");

  // Update URL hash if requested
  if (updateHash) {
    window.location.hash = leaderboard.toLowerCase();
  }
}

function preCopy() {
  //执行复制
  let btn = document.querySelector(".btn-pre-copy");
  let pre = document.querySelector("#copy-content");
  //为了实现复制功能。新增一个临时的textarea节点。使用他来复制内容
  let temp = document.createElement("textarea");
  temp.textContent = pre.textContent;
  pre.appendChild(temp);
  temp.select();
  document.execCommand("Copy");
  temp.remove();
  //修改按钮名
  btn.textContent = "Copied";
  //一定时间后吧按钮名改回来
  setTimeout(() => {
    btn.textContent = "Copy";
  }, 1500);
}

document.addEventListener('DOMContentLoaded', function () {
  var tabs = document.querySelectorAll('.tablinks:not(.sectionlinks)');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function (event) {
      openLeaderboard(this.getAttribute('data-leaderboard'));
      // Scroll to leaderboard section after a slight delay
      setTimeout(() => {
        document.querySelector('.leaderboard').scrollIntoView({ behavior: 'smooth' });
      }, 100);
    });
  });

  // Check URL hash for tab selection
  const hash = window.location.hash.slice(1).toLowerCase();
  if (hash === 'main' || hash === 'mm' || hash === 'text') {
    const tabName = hash.charAt(0).toUpperCase() + hash.slice(1);
    openLeaderboard(tabName, false);
    // Scroll to leaderboard section after a slight delay
    setTimeout(() => {
      document.querySelector('.leaderboard').scrollIntoView({ behavior: 'smooth' });
    }, 100);
  } else if (hash === 'about') {
    setTimeout(() => {
      document.querySelector('#about').scrollIntoView({ behavior: 'smooth' });
    }, 100);
  } else if (hash === 'news') {
    setTimeout(() => {
      document.querySelector('#news').scrollIntoView({ behavior: 'smooth' });
    }, 100);
  } else if (hash === 'resources') {
    setTimeout(() => {
      document.querySelector('#resources').scrollIntoView({ behavior: 'smooth' });
    }, 100);
  } else if (hash === 'examples') {
    setTimeout(() => {
      document.querySelector('#examples').scrollIntoView({ behavior: 'smooth' });
    }, 100);
  } else {
    // Open the 'lite' leaderboard by default if no hash
    openLeaderboard('story,medical', false);
  }
});

const sidebarLinks = document.querySelectorAll('#sidebar a');
const sections = document.querySelectorAll('.link-section');
if (sidebarLinks.length > 0 && sections.length > 0) {
  window.addEventListener('scroll', () => {
    const scrollPosition = window.scrollY;

    sections.forEach((section, index) => {
      const sectionTop = section.offsetTop;
      const sectionHeight = section.offsetHeight;

      if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight && sidebarLinks[index]) {
        sidebarLinks.forEach(link => link.classList.remove('active'));
        sidebarLinks[index].classList.add('active');
      }
    });
  });
}
