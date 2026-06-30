/* ============================================================
   PLUME — Feed Page Logic
   Explore / Following tabs, post cards with images, composer,
   like/comment interactions, skeleton loading, suggested users
   ============================================================ */

(async () => {
  const { el, $, $$, timeAgo, escapeHtml, svgIcon, avatarEl, fmtNum, skeletonPost } = utils;

  const feedContainer = $('#feedContainer');
  const emptyState = $('#emptyState');
  const composerEl = $('#composer');
  let currentUser = null;
  let currentFeed = 'explore';

  // Wait for auth
  await new Promise(resolve => {
    if (window.__plumeUser !== undefined) return resolve();
    window.addEventListener('plume:auth', () => resolve(), { once: true });
  });
  currentUser = window.__plumeUser;

  // ---- Setup Composer ----
  setupComposer();

  // ---- Setup Tabs ----
  setupTabs();

  // ---- Load initial feed ----
  await loadFeed('explore');

  // ---- Load sidebar ----
  loadSidebar();

  // ============================================================
  // FUNCTIONS
  // ============================================================

  function setupTabs() {
    const tabs = $$('.tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', async () => {
        const feed = tab.dataset.feed;
        if (feed === currentFeed) return;

        // If not logged in and trying "following", prompt
        if (feed === 'following' && !currentUser) {
          alert('Sign in to see posts from people you follow.');
          return;
        }

        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentFeed = feed;
        await loadFeed(feed);
      });
    });
  }

  async function loadFeed(type) {
    // Show skeletons
    feedContainer.innerHTML = '';
    emptyState.hidden = true;
    const loadingWrap = el('div', { className: 'feed-loading' });
    for (let i = 0; i < 3; i++) loadingWrap.appendChild(skeletonPost());
    feedContainer.appendChild(loadingWrap);

    const res = type === 'following' ? await api.feedFollowing() : await api.feedExplore();

    feedContainer.innerHTML = '';

    if (res.error) {
      feedContainer.appendChild(el('div', {
        className: 'empty-state',
        innerHTML: `<h3>Something went wrong</h3><p>${escapeHtml(res.error)}</p>`,
      }));
      return;
    }

    const posts = res.posts || [];
    if (posts.length === 0) {
      emptyState.hidden = false;
      return;
    }

    posts.forEach((post, i) => {
      const card = renderPostCard(post, i);
      feedContainer.appendChild(card);
    });
  }

  function renderPostCard(post, index = 0) {
    const staggerClass = index < 8 ? `stagger-${index + 1}` : '';

    const card = el('div', { className: `post-card fade-in-up ${staggerClass}`, id: `post-${post.id}` });

    // Header
    const header = el('div', { className: 'post-header' });
    const avatarLink = el('a', { href: `/profile.html?u=${post.author.username}` }, [
      avatarEl(post.author),
    ]);

    const authorInfo = el('div', { className: 'post-author-info' });
    authorInfo.appendChild(el('a', {
      href: `/profile.html?u=${post.author.username}`,
      className: 'post-display-name',
      textContent: post.author.displayName || post.author.username,
    }));
    authorInfo.appendChild(el('span', {
      className: 'post-username',
      textContent: ` @${post.author.username}`,
    }));

    const meta = el('div', { className: 'post-meta' });
    meta.appendChild(el('a', {
      href: `/post.html?id=${post.id}`,
      className: 'post-time',
      textContent: timeAgo(post.createdAt),
      title: new Date(post.createdAt).toLocaleString(),
    }));

    // Delete button for own posts
    if (currentUser && currentUser.id === post.author.id) {
      const menuBtn = el('button', {
        className: 'post-menu-btn',
        innerHTML: svgIcon('trash', 16),
        title: 'Delete post',
        onClick: async (e) => {
          e.stopPropagation();
          if (!confirm('Delete this post?')) return;
          const res = await api.deletePost(post.id);
          if (!res.error) {
            card.style.opacity = '0';
            card.style.transform = 'translateY(-10px)';
            setTimeout(() => card.remove(), 300);
          }
        },
      });
      meta.appendChild(menuBtn);
    }

    header.appendChild(avatarLink);
    header.appendChild(authorInfo);
    header.appendChild(meta);
    card.appendChild(header);

    // Text
    if (post.text) {
      card.appendChild(el('div', { className: 'post-text', textContent: post.text }));
    }

    // Image
    if (post.imageUrl) {
      const imgWrap = el('div', { className: 'post-image-wrap' });
      const img = el('img', {
        className: 'post-image',
        src: post.imageUrl,
        alt: 'Post image',
        loading: 'lazy',
      });
      img.onerror = () => imgWrap.remove();
      imgWrap.appendChild(img);
      imgWrap.appendChild(el('div', { className: 'post-image-overlay' }));
      card.appendChild(imgWrap);
    }

    // Actions
    const actions = el('div', { className: 'post-actions' });

    // Like
    const likeBtn = el('button', {
      className: `action-btn like-btn ${post.likedByMe ? 'is-liked' : ''}`,
      innerHTML: `${svgIcon('heart')} <span class="like-count">${post.likeCount || ''}</span>`,
      onClick: async (e) => {
        e.stopPropagation();
        if (!currentUser) { window.location.href = '/login.html'; return; }
        const res = await api.togglePostLike(post.id);
        if (!res.error) {
          post.likedByMe = res.liked;
          post.likeCount = res.likeCount;
          likeBtn.classList.toggle('is-liked', res.liked);
          likeBtn.querySelector('.like-count').textContent = res.likeCount || '';
        }
      },
    });
    actions.appendChild(likeBtn);

    // Comment link
    const commentBtn = el('a', {
      className: 'action-btn comment-btn',
      href: `/post.html?id=${post.id}`,
      innerHTML: `${svgIcon('comment')} <span>${post.commentCount || ''}</span>`,
    });
    actions.appendChild(commentBtn);

    card.appendChild(actions);
    return card;
  }

  function setupComposer() {
    if (!composerEl) return;

    if (!currentUser) {
      composerEl.innerHTML = `
        <div style="text-align:center; padding: 16px; color: var(--text-secondary); font-size: 14px; width: 100%;">
          <a href="/login.html" style="color: var(--ember-light); font-weight: 600;">Sign in</a> to share your thoughts.
        </div>
      `;
      return;
    }

    const composerAvatar = $('#composerAvatar');
    if (composerAvatar) {
      composerAvatar.innerHTML = '';
      composerAvatar.appendChild(avatarEl(currentUser));
    }

    const textInput = $('#composerText');
    const imageInput = $('#composerImage');
    const submitBtn = $('#composerSubmit');
    const charCount = $('#charCount');
    const maxLen = 500;

    textInput.addEventListener('input', () => {
      const remaining = maxLen - textInput.value.length;
      charCount.textContent = remaining;
      charCount.className = 'char-count' + (remaining < 50 ? ' warn' : '') + (remaining < 20 ? ' danger' : '');
      submitBtn.disabled = !textInput.value.trim() || remaining < 0;

      // Auto-grow
      textInput.style.height = 'auto';
      textInput.style.height = textInput.scrollHeight + 'px';
    });

    submitBtn.addEventListener('click', async () => {
      const text = textInput.value.trim();
      if (!text) return;

      submitBtn.disabled = true;
      submitBtn.textContent = 'Posting…';

      const res = await api.createPost(text, imageInput.value.trim());

      if (res.error) {
        alert(res.error);
        submitBtn.disabled = false;
        submitBtn.textContent = 'Post';
        return;
      }

      // Prepend new post
      const card = renderPostCard(res.post, 0);
      card.classList.add('fade-in-up');
      if (feedContainer.firstChild) {
        feedContainer.insertBefore(card, feedContainer.firstChild);
      } else {
        feedContainer.appendChild(card);
      }
      emptyState.hidden = true;

      // Reset composer
      textInput.value = '';
      imageInput.value = '';
      charCount.textContent = maxLen;
      charCount.className = 'char-count';
      submitBtn.disabled = true;
      submitBtn.textContent = 'Post';
      textInput.style.height = 'auto';
    });
  }

  async function loadSidebar() {
    const suggestedContainer = $('#suggestedUsers');
    if (!suggestedContainer) return;

    // Load explore feed to get unique authors for suggestions
    const res = await api.feedExplore();
    if (res.error || !res.posts) return;

    // Get unique authors, excluding current user
    const seen = new Set();
    const authors = [];
    for (const post of res.posts) {
      if (!post.author || seen.has(post.author.id)) continue;
      if (currentUser && post.author.id === currentUser.id) continue;
      seen.add(post.author.id);
      authors.push(post.author);
      if (authors.length >= 4) break;
    }

    suggestedContainer.innerHTML = '';
    for (const user of authors) {
      const row = el('div', { className: 'user-suggest' });
      row.appendChild(el('a', { href: `/profile.html?u=${user.username}` }, [
        avatarEl(user, 'avatar-sm'),
      ]));
      const info = el('div', { className: 'user-suggest-info' });
      info.appendChild(el('a', {
        href: `/profile.html?u=${user.username}`,
        className: 'user-suggest-name',
        textContent: user.displayName || user.username,
      }));
      info.appendChild(el('span', {
        className: 'user-suggest-handle',
        textContent: `@${user.username}`,
      }));
      row.appendChild(info);
      suggestedContainer.appendChild(row);
    }
  }
})();
