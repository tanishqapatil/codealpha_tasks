/* ============================================================
   PLUME — Single Post Page Logic
   Post detail, threaded comments, reply, like
   ============================================================ */

(async () => {
  const { el, $, timeAgo, fullDate, escapeHtml, svgIcon, avatarEl } = utils;

  const postRoot = $('#postRoot');
  if (!postRoot) return;

  const params = new URLSearchParams(window.location.search);
  const postId = params.get('id');
  if (!postId) {
    postRoot.innerHTML = '<div class="empty-state"><h3>No post specified</h3></div>';
    return;
  }

  let currentUser = null;
  await new Promise(resolve => {
    if (window.__plumeUser !== undefined) return resolve();
    window.addEventListener('plume:auth', () => resolve(), { once: true });
  });
  currentUser = window.__plumeUser;

  // Fetch post + comments
  const [postRes, commentsRes] = await Promise.all([
    api.getPost(postId),
    api.getPostComments(postId),
  ]);

  if (postRes.error) {
    postRoot.innerHTML = `<div class="empty-state"><h3>Post not found</h3><p>${escapeHtml(postRes.error)}</p></div>`;
    return;
  }

  const post = postRes.post;
  const comments = commentsRes.comments || [];

  document.title = `${(post.author.displayName || post.author.username)}: "${post.text.slice(0, 60)}…" · Plume`;

  // ---- Render Post Detail ----
  const detail = el('div', { className: 'post-detail' });

  const header = el('div', { className: 'post-header' });
  header.appendChild(el('a', { href: `/profile.html?u=${post.author.username}` }, [avatarEl(post.author)]));

  const authorInfo = el('div', { className: 'post-author-info' });
  authorInfo.appendChild(el('a', {
    href: `/profile.html?u=${post.author.username}`,
    className: 'post-display-name',
    textContent: post.author.displayName || post.author.username,
  }));
  authorInfo.appendChild(el('span', { className: 'post-username', textContent: ` @${post.author.username}` }));

  const meta = el('div', { className: 'post-meta' });
  if (currentUser && currentUser.id === post.author.id) {
    meta.appendChild(el('button', {
      className: 'post-menu-btn',
      innerHTML: svgIcon('trash', 16),
      title: 'Delete post',
      onClick: async () => {
        if (!confirm('Delete this post?')) return;
        const res = await api.deletePost(post.id);
        if (!res.error) window.location.href = '/';
      },
    }));
  }

  header.appendChild(authorInfo);
  header.appendChild(meta);
  detail.appendChild(header);

  detail.appendChild(el('div', { className: 'post-text', textContent: post.text }));

  if (post.imageUrl) {
    const imgWrap = el('div', { className: 'post-image-wrap' });
    const img = el('img', { className: 'post-image', src: post.imageUrl, alt: 'Post image' });
    img.onerror = () => imgWrap.remove();
    imgWrap.appendChild(img);
    detail.appendChild(imgWrap);
  }

  // Actions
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

  actions.appendChild(el('span', {
    className: 'action-btn comment-btn',
    innerHTML: `${svgIcon('comment')} <span>${comments.length || ''}</span>`,
  }));

  detail.appendChild(actions);
  detail.appendChild(el('div', { className: 'post-detail-time', textContent: fullDate(post.createdAt) }));

  postRoot.appendChild(detail);

  // ---- Comments Section ----
  const commentsSection = el('div', { className: 'comments-section' });
  commentsSection.appendChild(el('h3', { className: 'comments-title', textContent: `Comments (${comments.length})` }));

  // Comment composer
  if (currentUser) {
    const compose = el('div', { className: 'comment-compose' });
    compose.appendChild(avatarEl(currentUser, 'avatar-sm'));
    const body = el('div', { className: 'comment-compose-body' });
    const textarea = el('textarea', { rows: '2', placeholder: 'Add a comment…' });
    body.appendChild(textarea);
    const compActions = el('div', { className: 'comment-compose-actions' });
    const submitBtn = el('button', {
      className: 'btn btn-primary btn-sm',
      textContent: 'Comment',
      onClick: async () => {
        const text = textarea.value.trim();
        if (!text) return;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Posting…';
        const res = await api.addComment(postId, text);
        if (res.error) { alert(res.error); submitBtn.disabled = false; submitBtn.textContent = 'Comment'; return; }
        // Add comment to thread
        const commentItem = renderComment(res.comment);
        threadContainer.appendChild(commentItem);
        textarea.value = '';
        submitBtn.disabled = false;
        submitBtn.textContent = 'Comment';
        // Update count
        commentsSection.querySelector('.comments-title').textContent = `Comments (${threadContainer.children.length})`;
      },
    });
    compActions.appendChild(submitBtn);
    body.appendChild(compActions);
    compose.appendChild(body);
    commentsSection.appendChild(compose);
  } else {
    commentsSection.appendChild(el('div', {
      className: 'login-prompt',
      innerHTML: `<a href="/login.html">Sign in</a> to join the conversation.`,
    }));
  }

  // Threaded comments
  const threadContainer = el('div', { className: 'comment-thread' });

  // Organize into threads
  const topLevel = comments.filter(c => !c.parentComment);
  const byParent = {};
  comments.forEach(c => {
    if (c.parentComment) {
      if (!byParent[c.parentComment]) byParent[c.parentComment] = [];
      byParent[c.parentComment].push(c);
    }
  });

  if (comments.length === 0) {
    threadContainer.appendChild(el('div', { className: 'no-comments', textContent: 'No comments yet. Be the first to share your thoughts.' }));
  } else {
    topLevel.forEach((comment, i) => {
      threadContainer.appendChild(renderComment(comment, i));
      // Render replies
      const replies = byParent[comment.id];
      if (replies && replies.length > 0) {
        const repliesWrap = el('div', { className: 'comment-replies' });
        replies.forEach((reply, j) => {
          repliesWrap.appendChild(renderComment(reply, j));
          // Second-level replies
          const subReplies = byParent[reply.id];
          if (subReplies && subReplies.length > 0) {
            const subWrap = el('div', { className: 'comment-replies' });
            subReplies.forEach(sub => subWrap.appendChild(renderComment(sub)));
            repliesWrap.appendChild(subWrap);
          }
        });
        threadContainer.appendChild(repliesWrap);
      }
    });
  }

  commentsSection.appendChild(threadContainer);
  postRoot.appendChild(commentsSection);

  // ---- Render a single comment ----
  function renderComment(comment, index = 0) {
    const item = el('div', {
      className: 'comment-item fade-in-up',
      style: { animationDelay: `${index * 0.05}s` },
      id: `comment-${comment.id}`,
    });

    item.appendChild(el('a', { href: `/profile.html?u=${comment.author.username}` }, [
      avatarEl(comment.author, 'avatar-sm'),
    ]));

    const body = el('div', { className: 'comment-body' });

    const authorRow = el('div', { className: 'comment-author' });
    authorRow.appendChild(el('a', {
      href: `/profile.html?u=${comment.author.username}`,
      className: 'comment-author-name',
      textContent: comment.author.displayName || comment.author.username,
    }));
    authorRow.appendChild(el('span', { className: 'comment-time', textContent: timeAgo(comment.createdAt) }));
    body.appendChild(authorRow);

    body.appendChild(el('div', { className: 'comment-text', textContent: comment.text }));

    // Comment actions
    const cActions = el('div', { className: 'comment-actions' });

    // Like
    const cLikeBtn = el('button', {
      className: `action-btn like-btn ${comment.likedByMe ? 'is-liked' : ''}`,
      innerHTML: `${svgIcon('heart', 15)} <span>${comment.likeCount || ''}</span>`,
      onClick: async () => {
        if (!currentUser) { window.location.href = '/login.html'; return; }
        const res = await api.toggleCommentLike(comment.id);
        if (!res.error) {
          cLikeBtn.classList.toggle('is-liked', res.liked);
          cLikeBtn.querySelector('span').textContent = res.likeCount || '';
        }
      },
    });
    cActions.appendChild(cLikeBtn);

    // Reply
    if (currentUser) {
      const replyBtn = el('button', {
        className: 'action-btn',
        innerHTML: `${svgIcon('reply', 15)} Reply`,
        onClick: () => {
          // Toggle reply form
          const existing = item.parentElement.querySelector(`.reply-form[data-parent="${comment.id}"]`);
          if (existing) { existing.remove(); return; }

          const form = el('div', { className: 'reply-form', dataset: { parent: comment.id } });
          const textarea = el('textarea', { rows: '1', placeholder: `Reply to ${comment.author.displayName || comment.author.username}…` });
          const sendBtn = el('button', {
            className: 'btn btn-primary btn-sm',
            textContent: 'Reply',
            onClick: async () => {
              const text = textarea.value.trim();
              if (!text) return;
              sendBtn.disabled = true;
              const res = await api.addComment(postId, text, comment.id);
              if (res.error) { alert(res.error); sendBtn.disabled = false; return; }
              form.remove();
              // Find or create replies container
              let repliesWrap = item.nextElementSibling;
              if (!repliesWrap || !repliesWrap.classList.contains('comment-replies')) {
                repliesWrap = el('div', { className: 'comment-replies' });
                item.after(repliesWrap);
              }
              repliesWrap.appendChild(renderComment(res.comment));
            },
          });
          form.appendChild(textarea);
          form.appendChild(sendBtn);
          item.after(form);
          textarea.focus();
        },
      });
      cActions.appendChild(replyBtn);
    }

    // Delete
    if (currentUser && currentUser.id === comment.author.id) {
      const delBtn = el('button', {
        className: 'action-btn',
        innerHTML: svgIcon('trash', 15),
        onClick: async () => {
          if (!confirm('Delete this comment?')) return;
          const res = await api.deleteComment(comment.id);
          if (!res.error) {
            item.style.opacity = '0';
            setTimeout(() => item.remove(), 200);
          }
        },
      });
      cActions.appendChild(delBtn);
    }

    body.appendChild(cActions);
    item.appendChild(body);
    return item;
  }
})();
