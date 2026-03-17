(function() {
  'use strict';

  const API_URL = window.HEARST_CAROUSEL_API_URL || 'http://localhost:3001';

  class HeartVideoCarousel {
    constructor(config) {
      this.config = {
        carouselId: config.carouselId,
        playlistId: config.playlistId,
        apiEndpoint: API_URL,
        containerId: config.containerId,
        moduleTitle: config.moduleTitle || 'TRENDING SHORTS',
        showArrows: config.showArrows !== false,
        brand: config.brand || 'elle',
        ...config
      };
      
      this.init();
    }
    
    async init() {
      await this.loadCSS();
      await this.fetchVideos();
      this.render();
      this.setupIntersectionObserver();
      this.setupArrowListeners();
    }
    
    async loadCSS() {
      if (document.getElementById('hearst-carousel-styles')) return;
      
      const link = document.createElement('link');
      link.id = 'hearst-carousel-styles';
      link.rel = 'stylesheet';
      link.href = `${this.config.apiEndpoint}/widgets/carousel.css`;
      document.head.appendChild(link);
    }
    
    async fetchVideos() {
      try {
        let response;
        if (this.config.playlistId) {
          response = await fetch(
            `${this.config.apiEndpoint}/api/playlists/${this.config.playlistId}/videos`
          );
        } else if (this.config.carouselId) {
          // Fetch carousel config first, then playlist
          const carouselResponse = await fetch(
            `${this.config.apiEndpoint}/api/carousels/${this.config.carouselId}`
          );
          if (carouselResponse.ok) {
            const carousel = await carouselResponse.json();
            response = await fetch(
              `${this.config.apiEndpoint}/api/playlists/${carousel.playlist_id}/videos`
            );
          }
        }
        
        if (!response || !response.ok) throw new Error('Failed to fetch videos');
        this.videos = await response.json();
      } catch (error) {
        console.error('Error fetching videos:', error);
        this.videos = [];
      }
    }
    
    render() {
      const container = document.getElementById(this.config.containerId);
      if (!container) {
        console.error('Container not found:', this.config.containerId);
        return;
      }
      this.container = container;
      
      const titleHtml = this.config.moduleTitle
        ? `<h2 class="hearst-carousel-title">${this.escapeHtml(this.config.moduleTitle)}</h2>`
        : '';
      const arrowsHtml = this.config.showArrows
        ? `<button type="button" class="hearst-carousel-arrow hearst-carousel-prev" aria-label="Previous">‹</button><button type="button" class="hearst-carousel-arrow hearst-carousel-next" aria-label="Next">›</button>`
        : '';
      
      container.innerHTML = `
        <div class="hearst-carousel">
          ${titleHtml}
          <div class="carousel-wrapper">
            ${arrowsHtml}
            <div class="carousel-track">
              ${(this.videos || []).map(video => this.renderVideoCard(video)).join('')}
            </div>
          </div>
        </div>
      `;
      
      this.setupEventListeners(container);
    }
    
    setupArrowListeners() {
      if (!this.container) return;
      const wrapper = this.container.querySelector('.carousel-wrapper');
      if (!wrapper) return;
      const track = wrapper.querySelector('.carousel-track');
      const prevBtn = wrapper.querySelector('.hearst-carousel-prev');
      const nextBtn = wrapper.querySelector('.hearst-carousel-next');
      if (prevBtn && track) {
        prevBtn.addEventListener('click', () => {
          track.scrollBy({ left: -track.offsetWidth * 0.8, behavior: 'smooth' });
        });
      }
      if (nextBtn && track) {
        nextBtn.addEventListener('click', () => {
          track.scrollBy({ left: track.offsetWidth * 0.8, behavior: 'smooth' });
        });
      }
    }
    
    renderVideoCard(video) {
      const videoUrl = `${this.config.apiEndpoint}${video.video_url}`;
      const thumbnailUrl = video.thumbnail_url 
        ? `${this.config.apiEndpoint}${video.thumbnail_url}`
        : '';
      
      return `
        <div class="carousel-item" data-video-id="${video.id}">
          <div class="video-wrapper">
            <video 
              src="${videoUrl}"
              poster="${thumbnailUrl}"
              muted
              loop
              playsinline
            ></video>
            <div class="play-overlay">▶</div>
          </div>
          
          <div class="video-meta">
            <h3 class="video-title">${this.escapeHtml(video.title)}</h3>
            ${video.article_url ? `
              <a href="${video.article_url}" class="read-article" target="_blank">
                Read the article →
              </a>
            ` : ''}
          </div>
        </div>
      `;
    }
    
    escapeHtml(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }
    
    setupEventListeners(container) {
      // Click to open fullscreen player or article
      container.querySelectorAll('.carousel-item').forEach(item => {
        item.addEventListener('click', (e) => {
          if (!e.target.closest('.read-article')) {
            const videoId = item.dataset.videoId;
            this.openFullscreenPlayer(videoId);
          }
        });
      });
    }
    
    setupIntersectionObserver() {
      const items = document.querySelectorAll('.carousel-item');
      if (items.length === 0) return;
      
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          const video = entry.target.querySelector('video');
          if (!video) return;
          
          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      }, { threshold: 0.5 });
      
      items.forEach(item => observer.observe(item));
    }
    
    openFullscreenPlayer(videoId) {
      const video = this.videos.find(v => v.id === videoId);
      if (!video) return;
      
      const brandName = this.config.brand === 'elle' ? 'Elle' : "Harper's Bazaar";
      const videoUrl = `${this.config.apiEndpoint}${video.video_url}`;
      const title = this.escapeHtml(video.title);
      const articleLink = video.article_url
        ? `<a href="${video.article_url}" class="hearst-immersive-read-article" target="_blank">Read the story →</a>`
        : '';
      
      const overlay = document.createElement('div');
      overlay.id = 'hearst-immersive-overlay';
      overlay.className = 'hearst-immersive-overlay';
      overlay.innerHTML = `
        <div class="hearst-immersive-player">
          <div class="hearst-immersive-header">
            <h2>[${brandName}] video shorts</h2>
            <button type="button" class="hearst-immersive-close" aria-label="Close">×</button>
          </div>
          <div class="hearst-immersive-video-container">
            <video src="${videoUrl}" playsinline controls autoplay></video>
            <div class="hearst-immersive-info">
              <h3>${title}</h3>
              ${articleLink}
            </div>
          </div>
        </div>
      `;
      
      document.body.appendChild(overlay);
      
      const closeBtn = overlay.querySelector('.hearst-immersive-close');
      const close = () => {
        const v = overlay.querySelector('video');
        if (v) v.pause();
        overlay.remove();
      };
      
      closeBtn.addEventListener('click', close);
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) close();
      });
      document.addEventListener('keydown', function onEsc(e) {
        if (e.key === 'Escape') {
          close();
          document.removeEventListener('keydown', onEsc);
        }
      });
      
      const vid = overlay.querySelector('video');
      if (vid) vid.play().catch(function() {});
    }
  }
  
  window.HeartVideoCarousel = HeartVideoCarousel;
  
  // Auto-init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCarousels);
  } else {
    initCarousels();
  }
  
  function initCarousels() {
    document.querySelectorAll('[data-hearst-carousel]').forEach(el => {
      const playlistId = el.dataset.playlistId;
      const carouselId = el.dataset.carouselId;
      const containerId = el.id || `hearst-carousel-${Date.now()}`;
      const moduleTitle = el.dataset.moduleTitle || 'TRENDING SHORTS';
      const showArrows = el.dataset.showArrows !== 'false';
      const brand = el.dataset.brand || 'elle';
      
      if (!el.id) {
        el.id = containerId;
      }
      
      if (playlistId || carouselId) {
        new HeartVideoCarousel({
          playlistId,
          carouselId,
          containerId,
          moduleTitle,
          showArrows,
          brand
        });
      }
    });
  }
})();
