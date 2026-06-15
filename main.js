const authKey = "hmaiAuthState";
const postStorageKey = "hmaiForumPosts";
const reactionStorageKey = "hmaiPostReactions";
const apiBase = (window.HMAI_API_BASE || "").replace(/\/$/, "");

const categoryLabels = {
  clinical: "临床文本",
  guideline: "指南问答",
  research: "科研设计",
  tool: "工具经验",
  ethics: "合规伦理",
};

const seedPosts = [
  {
    id: "seed-privacy-note",
    title: "临床文本如何脱敏后再交给 AI 处理？",
    category: "clinical",
    dept: "全科 / 医务管理",
    body: "建议从字段删除、规则替换、院内工具、结构化输出和人工复核流程几个层面建立最小必要信息表。",
    author: "社区编辑部",
    createdAt: "2026-06-15T08:30:00+08:00",
    replies: 18,
    views: 426,
    likes: 32,
    favorites: 21,
    pinned: true,
  },
  {
    id: "seed-guideline-rag",
    title: "指南推荐意见更新后，如何整理变化点？",
    category: "guideline",
    dept: "心血管 / 肿瘤 / 药学",
    body: "建议输出推荐意见、证据等级、变化原因、适用人群和引用来源，避免只给结论。",
    author: "指南共读小组",
    createdAt: "2026-06-14T17:40:00+08:00",
    replies: 12,
    views: 318,
    likes: 27,
    favorites: 18,
    pinned: false,
  },
  {
    id: "seed-pico-screening",
    title: "AI 生成的 PICO 问题如何人工筛选？",
    category: "research",
    dept: "临床科研",
    body: "AI 可以生成候选问题，但创新性、伦理边界、数据可得性和可实施性仍需人工判断。",
    author: "科研方法组",
    createdAt: "2026-06-13T20:10:00+08:00",
    replies: 9,
    views: 275,
    likes: 19,
    favorites: 15,
    pinned: false,
  },
  {
    id: "seed-tool-eval",
    title: "医学文献总结工具应该如何做质量评估？",
    category: "tool",
    dept: "文献阅读",
    body: "可以从关键信息遗漏、错误推断、结论夸大、引用来源和人工复核成本几个角度建立评估表。",
    author: "工具评测组",
    createdAt: "2026-06-12T11:25:00+08:00",
    replies: 7,
    views: 198,
    likes: 16,
    favorites: 10,
    pinned: false,
  },
  {
    id: "seed-ethics-review",
    title: "哪些医学 AI 使用场景需要额外审核？",
    category: "ethics",
    dept: "合规伦理",
    body: "涉及真实患者资料、诊疗建议、自动化决策、外部平台上传和科研发表时，应优先考虑伦理、隐私和责任边界。",
    author: "合规工作组",
    createdAt: "2026-06-11T09:00:00+08:00",
    replies: 15,
    views: 361,
    likes: 24,
    favorites: 19,
    pinned: false,
  },
];

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getAuthState() {
  return readJson(authKey, { status: "guest", name: "访客", role: "guest", roleLabel: "访客" });
}

function setAuthState(state) {
  writeJson(authKey, { ...getAuthState(), ...state });
}

function getForumPosts() {
  const localPosts = readJson(postStorageKey, []);
  const usedIds = new Set(localPosts.map((post) => post.id));
  return [...localPosts, ...seedPosts.filter((post) => !usedIds.has(post.id))];
}

function getReactions() {
  return readJson(reactionStorageKey, {});
}

function hasSensitivePattern(text) {
  const patterns = [
    /\b\d{17}[\dXx]\b/,
    /\b1[3-9]\d{9}\b/,
    /(住院号|门诊号|病案号|身份证|手机号|电话|姓名)[:：]?\s*[\w\u4e00-\u9fa5-]{2,}/,
  ];
  return patterns.some((pattern) => pattern.test(text));
}

function updateAuthCard() {
  const card = document.querySelector("#authStateCard");
  if (!card) return;

  const state = getAuthState();
  const statusText = {
    guest: "未登录",
    logged_in: "已登录",
    pending: "审核中",
    verified: "已认证",
  }[state.status || "guest"];

  card.innerHTML = `
    <span>${statusText}</span>
    <strong>${state.name || "访客"}</strong>
    <p>${state.roleLabel || "完成身份信息后，可进入讨论、投稿和医生工作区演示。"}</p>
  `;
}

function renderProfile() {
  const profileCard = document.querySelector("#profileCard");
  if (!profileCard) return;

  const state = getAuthState();
  const statusText = {
    guest: "未登录",
    logged_in: "已登录",
    pending: "资格审核中",
    verified: "资格已通过",
  }[state.status] || "未登录";

  profileCard.innerHTML = `
    <span class="tag ${state.status === "verified" ? "green" : "blue"}">${statusText}</span>
    <h2>${state.name || "访客用户"}</h2>
    <p>${state.roleLabel || "普通访问者"}</p>
    <dl class="profile-meta">
      <dt>联系方式</dt><dd>${state.contact || "待填写"}</dd>
      <dt>机构/学校</dt><dd>${state.institution || "待补充"}</dd>
      <dt>科室/专业</dt><dd>${state.specialty || "待补充"}</dd>
    </dl>
  `;
}

function renderLikedPosts() {
  const list = document.querySelector("#likedPostsList");
  if (!list) return;

  const reactions = getReactions();
  const likedPosts = getForumPosts().filter((post) => reactions[post.id]?.favorited);
  list.innerHTML = likedPosts.length
    ? likedPosts.map((post) => `
      <a class="liked-post-item" href="community.html">
        <span class="tag blue">${categoryLabels[post.category]}</span>
        <strong>${post.title}</strong>
        <p>${post.body}</p>
        <small>${post.dept || "未标注领域"} · ${post.favorites + 1} 收藏</small>
      </a>`).join("")
    : '<div class="empty-state">还没有收藏的讨论。进入讨论区后点击“收藏”，会汇总到这里。</div>';
}

function toggleReaction(postId, type) {
  const reactions = getReactions();
  reactions[postId] = reactions[postId] || { liked: false, favorited: false };
  if (type === "like") reactions[postId].liked = !reactions[postId].liked;
  if (type === "favorite") reactions[postId].favorited = !reactions[postId].favorited;
  writeJson(reactionStorageKey, reactions);
  renderLikedPosts();
}

function wireFilters() {
  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      const group = button.closest(".filter-group");
      const cards = document.querySelectorAll("[data-category]");
      group?.querySelectorAll("[data-filter]").forEach((item) => item.classList.toggle("active", item === button));
      cards.forEach((card) => {
        card.hidden = filter !== "all" && !card.dataset.category.includes(filter);
      });
    });
  });
}

function wireAuthForms() {
  const loginForm = document.querySelector("#loginForm");
  if (loginForm) {
    updateAuthCard();
    loginForm.addEventListener("submit", (event) => {
      event.preventDefault();
      setAuthState({
        name: document.querySelector("#loginName").value.trim(),
        contact: document.querySelector("#loginContact").value.trim(),
        status: "logged_in",
        roleLabel: "已登录用户",
        loggedInAt: new Date().toISOString(),
      });
      document.querySelector("#loginStatus").textContent = "登录状态已保存，可继续提交资格审核。";
      updateAuthCard();
    });
  }

  const reviewForm = document.querySelector("#reviewForm");
  if (reviewForm) {
    const roleLabels = { doctor: "执业医生", student: "医学生/研究生", researcher: "医学科研人员" };
    reviewForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const role = document.querySelector("#credentialRole").value;
      setAuthState({
        status: "pending",
        role,
        roleLabel: roleLabels[role],
        realName: document.querySelector("#realName").value.trim(),
        institution: document.querySelector("#institution").value.trim(),
        specialty: document.querySelector("#specialty").value.trim(),
        submittedAt: new Date().toISOString(),
      });
      document.querySelector("#reviewStatus").textContent = "资格材料已进入演示审核队列。正式环境应加密上传并人工审核。";
      updateAuthCard();
    });

    document.querySelector("#approveDemo")?.addEventListener("click", () => {
      const role = document.querySelector("#credentialRole").value || "doctor";
      setAuthState({ status: "verified", role, roleLabel: roleLabels[role] });
      document.querySelector("#reviewStatus").textContent = "演示状态已设为已认证。";
      updateAuthCard();
    });
  }

  document.querySelector("#logoutDemo")?.addEventListener("click", () => {
    localStorage.removeItem(authKey);
    document.querySelector("#reviewStatus").textContent = "已退出登录并清除本机认证状态。";
    updateAuthCard();
  });

  document.querySelector("#profileLogout")?.addEventListener("click", () => {
    localStorage.removeItem(authKey);
    window.location.href = "home.html";
  });
}

function wireForum() {
  const postList = document.querySelector("#postList");
  if (!postList) return;

  const state = { filter: "all", search: "", sort: "new", page: 1, pageSize: 5 };
  const modeStatus = document.querySelector("#publishModeStatus");
  if (modeStatus) {
    modeStatus.textContent = apiBase ? "在线发布模式" : "本地演示模式";
    modeStatus.classList.toggle("online", Boolean(apiBase));
  }

  function postScore(post, type) {
    const reaction = getReactions()[post.id] || {};
    if (type === "like") return post.likes + (reaction.liked ? 1 : 0);
    if (type === "favorite") return post.favorites + (reaction.favorited ? 1 : 0);
    return 0;
  }

  function updateCounts() {
    const counts = getForumPosts().reduce((acc, post) => {
      acc.all += 1;
      acc[post.category] = (acc[post.category] || 0) + 1;
      return acc;
    }, { all: 0 });
    const ids = { all: "countAll", clinical: "countClinical", guideline: "countGuideline", research: "countResearch", tool: "countTool", ethics: "countEthics" };
    Object.entries(ids).forEach(([key, id]) => {
      const node = document.querySelector(`#${id}`);
      if (node) node.textContent = counts[key] || 0;
    });
  }

  function filteredPosts() {
    const search = state.search.trim().toLowerCase();
    const posts = getForumPosts().filter((post) => {
      const matchesFilter = state.filter === "all" || post.category === state.filter;
      const text = `${post.title} ${post.body} ${post.dept} ${post.author}`.toLowerCase();
      return matchesFilter && (!search || text.includes(search));
    });
    posts.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (state.sort === "reply") return b.replies - a.replies;
      if (state.sort === "view") return b.views - a.views;
      if (state.sort === "like") return postScore(b, "like") - postScore(a, "like");
      if (state.sort === "favorite") return postScore(b, "favorite") - postScore(a, "favorite");
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    return posts;
  }

  function renderPosts() {
    updateCounts();
    const posts = filteredPosts();
    const totalPages = Math.max(1, Math.ceil(posts.length / state.pageSize));
    state.page = Math.min(state.page, totalPages);
    const pagePosts = posts.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);
    const reactions = getReactions();
    postList.innerHTML = pagePosts.length
      ? pagePosts.map((post) => {
        const reaction = reactions[post.id] || {};
        const liked = Boolean(reaction.liked);
        const favorited = Boolean(reaction.favorited);
        return `
          <article class="post-card" data-post-id="${post.id}">
            <div class="post-main">
              <div class="post-meta"><span class="tag blue">${categoryLabels[post.category]}</span>${post.pinned ? '<span class="tag gold">置顶</span>' : ""}<span>${post.dept || "未标注领域"}</span></div>
              <h3>${post.title}</h3>
              <p>${post.body}</p>
              <div class="post-foot"><span>${post.author}</span><span>${new Date(post.createdAt).toLocaleDateString("zh-CN")}</span><span>${post.replies} 回复</span><span>${post.views} 浏览</span></div>
            </div>
            <div class="post-actions" aria-label="帖子操作">
              <button class="post-action ${liked ? "active" : ""}" type="button" data-action="like" data-post-id="${post.id}" aria-pressed="${liked}"><span>赞</span><strong>${post.likes + (liked ? 1 : 0)}</strong></button>
              <button class="post-action ${favorited ? "active favorite" : ""}" type="button" data-action="favorite" data-post-id="${post.id}" aria-pressed="${favorited}"><span>收藏</span><strong>${post.favorites + (favorited ? 1 : 0)}</strong></button>
            </div>
          </article>`;
      }).join("")
      : '<div class="empty-state">暂无匹配讨论</div>';
    document.querySelector("#pageInfo").textContent = `第 ${state.page} / ${totalPages} 页`;
    document.querySelector("#prevPage").disabled = state.page <= 1;
    document.querySelector("#nextPage").disabled = state.page >= totalPages;
  }

  document.querySelectorAll("[data-forum-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      state.filter = button.dataset.forumFilter;
      state.page = 1;
      document.querySelectorAll("[data-forum-filter]").forEach((item) => item.classList.toggle("active", item === button));
      renderPosts();
    });
  });
  document.querySelector("#forumSearch")?.addEventListener("input", (event) => {
    state.search = event.target.value;
    state.page = 1;
    renderPosts();
  });
  document.querySelector("#forumSort")?.addEventListener("change", (event) => {
    state.sort = event.target.value;
    state.page = 1;
    renderPosts();
  });
  document.querySelector("#prevPage")?.addEventListener("click", () => {
    state.page = Math.max(1, state.page - 1);
    renderPosts();
  });
  document.querySelector("#nextPage")?.addEventListener("click", () => {
    state.page += 1;
    renderPosts();
  });
  postList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    toggleReaction(button.dataset.postId, button.dataset.action);
    renderPosts();
  });

  document.querySelector("#newPostForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const status = document.querySelector("#postStatus");
    const body = document.querySelector("#postBody").value.trim();
    if (hasSensitivePattern(body)) {
      status.textContent = "检测到可能的身份信息，请先脱敏后再发布。";
      return;
    }
    const auth = getAuthState();
    const post = {
      id: `local-${Date.now()}`,
      title: document.querySelector("#postTitle").value.trim(),
      category: document.querySelector("#postCategory").value,
      dept: document.querySelector("#postDept").value.trim() || "未标注领域",
      body,
      author: auth.name || "本地用户",
      createdAt: new Date().toISOString(),
      replies: 0,
      views: 1,
      likes: 0,
      favorites: 0,
      pinned: false,
    };
    writeJson(postStorageKey, [post, ...readJson(postStorageKey, [])]);
    status.textContent = "已保存到本地演示讨论列表。";
    event.target.reset();
    state.filter = "all";
    state.sort = "new";
    state.page = 1;
    renderPosts();
  });

  document.querySelector("#postBody")?.addEventListener("input", (event) => {
    const status = document.querySelector("#postStatus");
    status.textContent = hasSensitivePattern(event.target.value) ? "检测到可能的身份信息，请先脱敏。" : "";
  });

  renderPosts();
}

function wireDoctorWorkspace() {
  const doctorGate = document.querySelector("#doctorGate");
  if (doctorGate) {
    const auth = getAuthState();
    const locked = auth.status !== "verified" || auth.role !== "doctor";
    document.body.classList.toggle("doctor-locked", locked);
    document.body.classList.toggle("doctor-unlocked", !locked);
    doctorGate.innerHTML = locked
      ? `<div class="gate-card"><span class="tag red">需要医生认证</span><h1>医生专属工作区</h1><p>该页面面向已通过资格审核的执业医生开放。请先完成登录与医生资格审核，再上传或管理手术照片、检查结果等医学资料。</p><div class="button-row"><a class="btn primary" href="auth.html">前往认证</a><a class="btn" href="home.html">返回首页</a></div></div>`
      : `<div class="gate-card verified"><span class="tag green">已通过医生认证</span><h1>医生专属工作区</h1><p>${auth.name || "医生"}，请仅上传已获授权并完成脱敏的医学资料。静态演示不会把文件上传到服务器。</p></div>`;
  }

  const form = document.querySelector("#clinicalUploadForm");
  if (!form) return;
  const photoInput = document.querySelector("#surgeryPhotos");
  const reportInput = document.querySelector("#examReports");
  const photoGrid = document.querySelector("#photoPreviewGrid");
  const reportList = document.querySelector("#reportPreviewList");
  const status = document.querySelector("#uploadStatus");

  photoInput.addEventListener("change", () => {
    photoGrid.innerHTML = "";
    Array.from(photoInput.files || []).slice(0, 12).forEach((file) => {
      const item = document.createElement("figure");
      item.className = "media-thumb";
      item.innerHTML = `<img alt="手术照片预览" src="${URL.createObjectURL(file)}"><figcaption>${file.name}</figcaption>`;
      photoGrid.appendChild(item);
    });
  });

  reportInput.addEventListener("change", () => {
    reportList.innerHTML = "";
    Array.from(reportInput.files || []).slice(0, 12).forEach((file) => {
      const item = document.createElement("li");
      item.innerHTML = `<strong>${file.name}</strong><span>${Math.ceil(file.size / 1024)} KB</span>`;
      reportList.appendChild(item);
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = ["#caseCode", "#caseSummary", "#deidNote"].map((selector) => document.querySelector(selector).value).join(" ");
    status.textContent = hasSensitivePattern(text)
      ? "检测到可能的姓名、电话、身份证号或病案标识，请进一步脱敏。"
      : "资料已保存为本地演示记录。正式环境需上传至加密对象存储，并写入访问审计。";
  });
}

wireFilters();
wireAuthForms();
renderProfile();
renderLikedPosts();
wireForum();
wireDoctorWorkspace();
