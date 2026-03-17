(function() {
  'use strict';

  const API_URL = window.HEARST_PLAYER_API_URL || 'http://localhost:3001';

  class HeartVideoPlayer {
    constructor(config) {
      this.config = {
        playlistId: config.playlistId,
        brand: config.brand || 'elle',
        apiEndpoint: API_URL,
        ...config
      };
      
      this.state = {
        isMinimized: true,
        isPlaying: false,
        currentIndex: 0,
        playlist: [],
        videosWatched: 0
      };
      
      this.init();
    }
    
    async init() {
      await this.loadCSS();
      await this.fetchPlaylist();
      this.render();
      this.attachEventListeners();
      this.setupIntersectionObserver();
    }
    
    async loadCSS() {
      return new Promise((resolve) => {
        if (document.getElementById('hearst-player-styles')) {
          resolve();
          return;
        }
        
        const link = document.createElement('link');
        link.id = 'hearst-player-styles';
        link.rel = 'stylesheet';
        link.href = `${this.config.apiEndpoint}/widgets/player.css`;
        link.onload = () => resolve();
        link.onerror = () => {
          console.warn('Failed to load player CSS');
          resolve(); // Continue even if CSS fails
        };
        document.head.appendChild(link);
      });
    }
    
    async fetchPlaylist() {
      try {
        const response = await fetch(
          `${this.config.apiEndpoint}/api/playlists/${this.config.playlistId}/videos`
        );
        if (!response.ok) throw new Error('Failed to fetch playlist');
        this.state.playlist = await response.json();
        
        if (this.state.playlist.length === 0) {
          console.warn('Playlist is empty');
        }
      } catch (error) {
        console.error('Error fetching playlist:', error);
        this.state.playlist = [];
      }
    }
    
    render() {
      const container = document.createElement('div');
      container.id = 'hearst-video-player';
      container.className = this.state.isMinimized ? 'minimized' : 'fullscreen';
      
      document.body.appendChild(container);
      this.container = container;
      this.updateContent();
    }
    
    updateContent() {
      if (!this.container) return;
      
      const currentVideo = this.state.playlist[this.state.currentIndex];
      if (!currentVideo) {
        this.container.innerHTML = '<div class="empty-state">No videos in playlist. Please add videos to this playlist in the CMS.</div>';
        return;
      }
      
      if (this.state.isMinimized) {
        this.container.innerHTML = this.renderMinimized(currentVideo);
      } else {
        this.container.innerHTML = this.renderFullscreen(currentVideo);
      }
      
      this.attachEventListeners();
      this.setupVideo();
    }
    
    renderMinimized(video) {
      const videoUrl = `${this.config.apiEndpoint}${video.video_url}`;
      const thumbnailUrl = video.thumbnail_url 
        ? `${this.config.apiEndpoint}${video.thumbnail_url}`
        : '';
      
      return `
        <div class="minimized-player" data-action="expand">
          <video 
            src="${videoUrl}"
            muted
            playsinline
            loop
            poster="${thumbnailUrl}"
          ></video>
          <div class="video-title">
            ${this.escapeHtml(video.title)}
          </div>
        </div>
      `;
    }
    
    renderFullscreen(video) {
      const videoUrl = `${this.config.apiEndpoint}${video.video_url}`;
      const brandName = this.config.brand === 'elle' ? 'Elle' : "Harper's Bazaar";
      const brandSlug = (this.config.brand || 'elle').toLowerCase().replace(/\s+/g, '');
      
      return `
        <div class="fullscreen-player">
          <header class="player-header">
            <button class="header-btn back-btn" data-action="minimize" aria-label="Close">‹</button>
            <h2 class="player-brand">[${brandName}] video shorts</h2>
            <button class="header-btn close-btn" data-action="minimize" aria-label="Close">×</button>
          </header>
          <div class="fullscreen-body">
          <div class="video-wrap">
            <div class="nav-arrow nav-prev" data-action="prev" aria-label="Previous">‹</div>
            <div class="video-container">
              <video id="main-video" src="${videoUrl}" playsinline></video>
              <div class="video-overlays">
                <button class="mute-btn" data-action="toggle-mute" aria-label="Toggle sound">
                  <span class="mute-icon muted">🔇</span>
                  <span class="mute-icon unmuted">🔊</span>
                </button>
                <div class="video-meta">
                  <span class="video-source">${brandSlug}</span>
                  <h3 class="video-title-overlay">${this.escapeHtml(video.title)}</h3>
                  ${video.article_url ? `<a href="${video.article_url}" class="read-article" target="_blank" rel="noopener">Read the story →</a>` : ''}
                </div>
                <div class="progress-wrap">
                  <input type="range" class="progress-bar" min="0" max="100" value="0" data-action="seek"/>
                  <div class="progress-fill" style="width:0%"></div>
                </div>
              </div>
            </div>
            <div class="nav-arrow nav-next" data-action="next" aria-label="Next">›</div>
          </div>
          <aside class="up-next-sidebar">
            <h4>Up next</h4>
            ${this.state.playlist.length > 1 ? [1,2,3].map(off => this.state.playlist[(this.state.currentIndex + off) % this.state.playlist.length]).filter(Boolean).slice(0, 3).map((v, i) => {
              const idx = (this.state.currentIndex + 1 + i) % this.state.playlist.length;
              return `<button type="button" class="up-next-item" data-action="goto" data-index="${idx}"><span class="up-next-title">${this.escapeHtml(v.title)}</span><span class="up-next-play">Play</span></button>`;
            }).join('') : '<p class="up-next-empty">No more videos</p>'}
          </aside>
          </div>
        </div>
      `;
    }
    
    escapeHtml(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }
    
    setupVideo() {
      const video = this.container.querySelector('video');
      if (!video) return;
      
      video.addEventListener('ended', () => {
        if (!this.state.isMinimized) this.next();
      });
      
      if (this.state.isMinimized) {
        video.muted = true;
        video.loop = true;
        return;
      }
      
      const progressBar = this.container.querySelector('.progress-bar');
      const progressFill = this.container.querySelector('.progress-fill');
      const updateProgress = () => {
        if (!progressBar || !progressFill) return;
        const pct = video.duration ? (100 * video.currentTime / video.duration) : 0;
        progressBar.value = pct;
        progressFill.style.width = pct + '%';
      };
      video.addEventListener('timeupdate', updateProgress);
      video.addEventListener('loadedmetadata', updateProgress);
      
      const muteBtn = this.container.querySelector('[data-action="toggle-mute"]');
      const updateMuteIcon = () => {
        if (!muteBtn) return;
        const muted = this.container.querySelector('.mute-icon.muted');
        const unmuted = this.container.querySelector('.mute-icon.unmuted');
        if (muted && unmuted) {
          muted.style.display = video.muted ? 'inline' : 'none';
          unmuted.style.display = video.muted ? 'none' : 'inline';
        }
      };
      video.addEventListener('volumechange', updateMuteIcon);
      updateMuteIcon();
    }
    
    attachEventListeners() {
      if (!this.container) return;
      
      this.container.addEventListener('click', (e) => {
        if (e.target.classList.contains('read-article')) return;
        const action = e.target.dataset.action || e.target.closest('[data-action]')?.dataset.action;
        switch (action) {
          case 'expand': this.expand(); break;
          case 'minimize': this.minimize(); break;
          case 'prev': this.prev(); break;
          case 'next': this.next(); break;
          case 'toggle-play': this.togglePlay(); break;
          case 'toggle-mute': this.toggleMute(); break;
          case 'goto':
            const idx = parseInt(e.target.closest('[data-action="goto"]').dataset.index, 10);
            if (!isNaN(idx)) this.gotoIndex(idx);
            break;
        }
      });
      
      const progressBar = this.container.querySelector('.progress-bar');
      if (progressBar) {
        progressBar.addEventListener('input', (e) => {
          const video = this.container.querySelector('#main-video, video');
          if (!video || !video.duration) return;
          const pct = parseFloat(e.target.value, 10);
          video.currentTime = (pct / 100) * video.duration;
        });
      }
      const mainVideo = this.container.querySelector('#main-video');
      if (mainVideo) {
        mainVideo.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.state.isMinimized) return;
          this.togglePlay();
        });
      }
      
      // Keyboard navigation
      document.addEventListener('keydown', (e) => {
        if (!this.container || this.state.isMinimized) return;
        
        if (e.key === 'ArrowLeft') {
          this.prev();
        } else if (e.key === 'ArrowRight') {
          this.next();
        } else if (e.key === 'Escape') {
          this.minimize();
        }
      });
      
      // Swipe gestures for mobile
      let touchStart = null;
      this.container.addEventListener('touchstart', (e) => {
        touchStart = e.touches[0].clientY;
      });
      
      this.container.addEventListener('touchend', (e) => {
        if (!touchStart) return;
        const touchEnd = e.changedTouches[0].clientY;
        const diff = touchStart - touchEnd;
        
        if (Math.abs(diff) > 50) {
          if (diff > 0) this.next();
          else this.prev();
        }
        touchStart = null;
      });
    }
    
    setupIntersectionObserver() {
      if (!this.container) return;
      
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          const video = this.container.querySelector('video');
          if (!video) return;
          
          if (entry.isIntersecting && this.state.isMinimized) {
            video.play().catch(() => {});
          } else if (!entry.isIntersecting && this.state.isMinimized) {
            video.pause();
          }
        });
      }, { threshold: 0.5 });
      
      observer.observe(this.container);
    }
    
    async expand() {
      this.state.isMinimized = false;
      this.container.className = 'fullscreen';
      this.updateContent();
      
      const video = this.container.querySelector('#main-video');
      if (video) {
        video.muted = false;
        await video.play().catch(() => {});
      }
    }
    
    minimize() {
      this.state.isMinimized = true;
      this.container.className = 'minimized';
      this.updateContent();
      
      const video = this.container.querySelector('video');
      if (video) {
        video.muted = true;
        video.play().catch(() => {});
      }
    }
    
    async next() {
      if (this.state.playlist.length === 0) return;
      
      this.state.videosWatched++;
      this.state.currentIndex = (this.state.currentIndex + 1) % this.state.playlist.length;
      this.updateContent();
      
      const video = this.container.querySelector('#main-video, video');
      if (video) {
        await video.play().catch(() => {});
      }
    }
    
    prev() {
      if (this.state.playlist.length === 0) return;
      
      this.state.currentIndex = this.state.currentIndex === 0 
        ? this.state.playlist.length - 1 
        : this.state.currentIndex - 1;
      this.updateContent();
      
      const video = this.container.querySelector('#main-video, video');
      if (video) {
        video.play().catch(() => {});
      }
    }
    
    togglePlay() {
      const video = this.container.querySelector('#main-video');
      if (!video) return;
      if (video.paused) video.play(); else video.pause();
    }
    
    toggleMute() {
      const video = this.container.querySelector('#main-video');
      if (!video) return;
      video.muted = !video.muted;
    }
    
    gotoIndex(index) {
      if (index < 0 || index >= this.state.playlist.length) return;
      this.state.currentIndex = index;
      this.updateContent();
      const video = this.container.querySelector('#main-video, video');
      if (video) video.play().catch(function() {});
    }
  }
  
  // Initialize when script loads
  window.HeartVideoPlayer = HeartVideoPlayer;
  
  // Auto-init if data attributes present
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPlayers);
  } else {
    initPlayers();
  }
  
  function initPlayers() {
    document.querySelectorAll('[data-hearst-player]').forEach(el => {
      // Skip if already initialized
      if (el.dataset.initialized === 'true') return;
      
      const playlistId = el.dataset.playlistId;
      const brand = el.dataset.brand;
      
      if (playlistId) {
        try {
          new HeartVideoPlayer({
            playlistId,
            brand
          });
          el.dataset.initialized = 'true';
        } catch (error) {
          console.error('Error initializing player:', error);
        }
      }
    });
  }
})();
