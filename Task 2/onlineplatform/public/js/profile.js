/* ============================================================
   PLUME — Profile Page Logic
   Banner, avatar, stats, follow/unfollow, user posts
   ============================================================ */

(async () => {
  const { el, $, timeAgo, escapeHtml, svgIcon, avatarEl, fmtNum } = utils;

  const profileRoot = $('#profileRoot');
  if (!profileRoot) return;

  // Get username from query string
  const params = new URLSearchParams(window.location.search);
  const username = params.get('u');
  if (!username) {
    profileRoot.innerHTML = '<div class="empty-state"><h3>No user specified</h3></div>';
    return;
  }

  let currentUser = null;
  await new Promise(resolve => {
    if (window.__plumeUser !== undefined) return resolve();
    window.addEventListener('plume:auth', () => resolve(), { once: true });
  });
  currentUser = window.__plumeUser;

  // Fetch profile data
  const [userRes, postsRes] = await Promise.all([
    api.getUser(username),
    api.getUserPosts(username),
  ]);

  if (userRes.error) {
    profileRoot.innerHTML = `<div class="empty-state"><h3>User not found</h3><p>${escapeHtml(userRes.error)}</p></div>`;
    return;
  }

  const user = userRes.user;
  const { followersCount, followingCount, isFollowing, isSelf } = userRes;
  const posts = postsRes.posts || [];

  document.title = `${user.displayName || user.username} · Plume`;

  // ---- Banner ----
  const banner = el('div', { className: 'profile-banner' });
  if (user.bannerUrl) {
    const bannerImg = el('img', { src: user.bannerUrl, alt: 'Profile banner' });
    bannerImg.onerror = () => { banner.style.background = 'linear-gradient(135deg, var(--bg-overlay), var(--bg-surface))'; bannerImg.remove(); };
    banner.appendChild(bannerImg);
  } else {
    banner.style.background = 'linear-gradient(135deg, var(--bg-overlay), var(--bg-surface))';
  }
  banner.appendChild(el('div', { className: 'profile-banner-overlay' }));
  profileRoot.appendChild(banner);

  // ---- Profile Header ----
  const header = el('div', { className: 'profile-header' });

  // Avatar
  const avatarWrap = el('div', { className: 'profile-avatar-wrap' });
  avatarWrap.appendChild(avatarEl(user, 'avatar-xl'));
  header.appendChild(avatarWrap);

  // Info
  const info = el('div', { className: 'profile-info' });
  info.appendChild(el('h1', { className: 'profile-display-name serif', textContent: user.displayName || user.username }));
  info.appendChild(el('div', { className: 'profile-username', textContent: `@${user.username}` }));

  if (user.bio) {
    info.appendChild(el('p', { className: 'profile-bio', textContent: user.bio }));
  }

  // Stats
  const stats = el('div', { className: 'profile-stats' });
  stats.appendChild(el('div', { className: 'stat' }, [
    el('span', { className: 'stat-value', textContent: fmtNum(posts.length) }),
    ` posts`,
  ]));

  const followersStat = el('button', { className: 'stat stat-clickable', onClick: () => openUserListModal('Followers', username, 'followers') }, [
    el('span', { className: 'stat-value', textContent: fmtNum(followersCount) }),
    ` followers`,
  ]);
  stats.appendChild(followersStat);

  const followingStat = el('button', { className: 'stat stat-clickable', onClick: () => openUserListModal('Following', username, 'following') }, [
    el('span', { className: 'stat-value', textContent: fmtNum(followingCount) }),
    ` following`,
  ]);
  stats.appendChild(followingStat);

  info.appendChild(stats);

  // Actions
  if (currentUser && !isSelf) {
    const actionsDiv = el('div', { className: 'profile-actions' });
    let following = isFollowing;
    const followBtn = el('button', {
      className: `btn btn-follow ${following ? 'btn-outline btn-following' : 'btn-primary'}`,
      textContent: following ? 'Following' : 'Follow',
      onClick: async () => {
        const res = await api.toggleFollow(username);
        if (!res.error) {
          following = res.following;
          followBtn.textContent = following ? 'Following' : 'Follow';
          followBtn.className = `btn btn-follow ${following ? 'btn-outline btn-following' : 'btn-primary'}`;
          // Update follower count
          const countEl = stats.querySelector('.stat:nth-child(2) .stat-value');
          const count = parseInt(countEl.textContent) + (following ? 1 : -1);
          countEl.textContent = fmtNum(count);
        }
      },
    });
    actionsDiv.appendChild(followBtn);
    info.appendChild(actionsDiv);
  }

  // Edit profile (own profile)
  if (currentUser && isSelf) {
    const actionsDiv = el('div', { className: 'profile-actions' });
    const editBtn = el('button', {
      className: 'btn btn-outline',
      textContent: 'Edit Profile',
      onClick: () => toggleEditForm(),
    });
    actionsDiv.appendChild(editBtn);
    info.appendChild(actionsDiv);
  }

  header.appendChild(info);
  profileRoot.appendChild(header);

  // ---- Edit Form (hidden) ----
  let editSection = null;
  function toggleEditForm() {
    if (editSection) {
      editSection.remove();
      editSection = null;
      return;
    }
    editSection = el('div', { className: 'profile-edit-section' });
    editSection.innerHTML = `
      <h3 class="serif">Edit your profile</h3>
      <label class="field"><span class="field-label">Display Name</span><input type="text" id="editName" value="${escapeHtml(user.displayName || '')}" maxlength="40"></label>
      <label class="field"><span class="field-label">Bio</span><textarea id="editBio" maxlength="200">${escapeHtml(user.bio || '')}</textarea></label>
      <label class="field"><span class="field-label">Avatar URL</span><input type="text" id="editAvatar" value="${escapeHtml(user.avatarUrl || '')}" placeholder="https://..."></label>
      <label class="field"><span class="field-label">Banner URL</span><input type="text" id="editBanner" value="${escapeHtml(user.bannerUrl || '')}" placeholder="https://..."></label>
      <div class="profile-edit-actions">
        <button class="btn btn-primary" id="editSave">Save changes</button>
        <button class="btn btn-ghost" id="editCancel">Cancel</button>
      </div>
    `;
    header.after(editSection);

    $('#editCancel').addEventListener('click', () => toggleEditForm());
    $('#editSave').addEventListener('click', async () => {
      const data = {
        displayName: $('#editName').value.trim(),
        bio: $('#editBio').value.trim(),
        avatarUrl: $('#editAvatar').value.trim(),
        bannerUrl: $('#editBanner').value.trim(),
      };
      const res = await api.updateProfile(data);
      if (res.error) { alert(res.error); return; }
      window.location.reload();
    });
  }

  // ---- Posts ----
  const postsSection = el('div', { className: 'profile-posts' });
  postsSection.appendChild(el('div', { className: 'profile-posts-title', textContent: 'Posts' }));

  if (posts.length === 0) {
    postsSection.appendChild(el('div', {
      className: 'empty-state',
      innerHTML: `<h3>No posts yet</h3><p>${isSelf ? 'Share something on the feed!' : 'This person hasn\'t posted yet.'}</p>`,
    }));
  } else {
    posts.forEach((post, i) => {
      postsSection.appendChild(renderProfilePostCard(post, i));
    });
  }

  profileRoot.appendChild(postsSection);

  // ---- Render a post card (lighter version) ----
  function renderProfilePostCard(post, index) {
    const card = el('div', { className: 'post-card fade-in-up', style: { animationDelay: `${index * 0.05}s` } });

    const header = el('div', { className: 'post-header' });
    header.appendChild(el('a', { href: `/profile.html?u=${post.author.username}` }, [avatarEl(post.author)]));

    const authorInfo = el('div', { className: 'post-author-info' });
    authorInfo.appendChild(el('a', {
      href: `/profile.html?u=${post.author.username}`,
      className: 'post-display-name',
      textContent: post.author.displayName || post.author.username,
    }));

    const meta = el('div', { className: 'post-meta' });
    meta.appendChild(el('a', {
      href: `/post.html?id=${post.id}`,
      className: 'post-time',
      textContent: timeAgo(post.createdAt),
    }));
    header.appendChild(authorInfo);
    header.appendChild(meta);
    card.appendChild(header);

    if (post.text) {
      card.appendChild(el('div', { className: 'post-text', textContent: post.text }));
    }

    if (post.imageUrl) {
      const imgWrap = el('div', { className: 'post-image-wrap' });
      const img = el('img', { className: 'post-image', src: post.imageUrl, alt: 'Post image', loading: 'lazy' });
      img.onerror = () => imgWrap.remove();
      imgWrap.appendChild(img);
      imgWrap.appendChild(el('div', { className: 'post-image-overlay' }));
      card.appendChild(imgWrap);
    }

    const actions = el('div', { className: 'post-actions' });

    const likeBtn = el('button', {
      className: `action-btn like-btn ${post.likedByMe ? 'is-liked' : ''}`,
      innerHTML: `${svgIcon('heart')} <span class="like-count">${post.likeCount || ''}</span>`,
      onClick: async () => {
        if (!currentUser) { window.location.href = '/login.html'; return; }
        const res = await api.togglePostLike(post.id);
        if (!res.error) {
          likeBtn.classList.toggle('is-liked', res.liked);
          likeBtn.querySelector('.like-count').textContent = res.likeCount || '';
        }
      },
    });
    actions.appendChild(likeBtn);

    actions.appendChild(el('a', {
      className: 'action-btn comment-btn',
      href: `/post.html?id=${post.id}`,
      innerHTML: `${svgIcon('comment')} <span>${post.commentCount || ''}</span>`,
    }));

    card.appendChild(actions);
    return card;
  }

  // ---- Instagram-style Followers / Following Modal ----
  async function openUserListModal(title, targetUsername, type) {
    // Remove any existing modal
    const existing = document.querySelector('.userlist-overlay');
    if (existing) existing.remove();

    // Build overlay
    const overlay = el('div', { className: 'userlist-overlay', onClick: (e) => {
      if (e.target === overlay) closeModal();
    }});

    const modal = el('div', { className: 'userlist-modal' });

    // Header
    const modalHeader = el('div', { className: 'userlist-header' });
    modalHeader.appendChild(el('h3', { className: 'userlist-title serif', textContent: title }));
    modalHeader.appendChild(el('button', {
      className: 'userlist-close',
      innerHTML: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
      onClick: closeModal,
    }));
    modal.appendChild(modalHeader);

    // Loading state
    const body = el('div', { className: 'userlist-body' });
    body.appendChild(el('div', { className: 'userlist-loading', textContent: 'Loading…' }));
    modal.appendChild(body);

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    // Animate in
    requestAnimationFrame(() => {
      overlay.classList.add('is-open');
    });

    // Prevent body scroll
    document.body.style.overflow = 'hidden';

    // Close on Escape
    const onKey = (e) => { if (e.key === 'Escape') closeModal(); };
    document.addEventListener('keydown', onKey);

    // Fetch data
    const res = type === 'followers'
      ? await api.getFollowers(targetUsername)
      : await api.getFollowing(targetUsername);

    body.innerHTML = '';

    if (res.error) {
      body.appendChild(el('div', { className: 'userlist-empty', textContent: res.error }));
      return;
    }

    const users = res.users || [];

    if (users.length === 0) {
      body.appendChild(el('div', { className: 'userlist-empty' }, [
        el('div', { className: 'userlist-empty-icon', innerHTML: svgIcon('user', 32) }),
        el('p', { textContent: type === 'followers' ? 'No followers yet' : 'Not following anyone yet' }),
      ]));
      return;
    }

    // Render user list
    users.forEach((u, i) => {
      const row = el('div', { className: 'userlist-row fade-in-up', style: { animationDelay: `${i * 0.04}s` } });

      const left = el('a', { href: `/profile.html?u=${u.username}`, className: 'userlist-row-left' });
      left.appendChild(avatarEl(u, ''));
      const nameCol = el('div', { className: 'userlist-row-info' });
      nameCol.appendChild(el('span', { className: 'userlist-row-name', textContent: u.displayName || u.username }));
      nameCol.appendChild(el('span', { className: 'userlist-row-handle', textContent: `@${u.username}` }));
      left.appendChild(nameCol);
      row.appendChild(left);

      // Follow/unfollow button (don't show for self)
      if (currentUser && currentUser.id !== u.id) {
        // We don't have isFollowing data from the list API, so show a generic "View" or "Follow" btn
        // For simplicity, we'll show a "View" button that navigates to their profile
        const viewBtn = el('a', {
          href: `/profile.html?u=${u.username}`,
          className: 'btn btn-outline btn-sm userlist-row-btn',
          textContent: 'View',
        });
        row.appendChild(viewBtn);
      }

      body.appendChild(row);
    });

    function closeModal() {
      overlay.classList.remove('is-open');
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      setTimeout(() => overlay.remove(), 250);
    }
  }
})();
