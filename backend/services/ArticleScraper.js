import axios from 'axios';
import * as cheerio from 'cheerio';
import fs from 'fs/promises';
import path from 'path';

export class ArticleScraper {
  async scrapeArticle(url) {
    try {
      // Fetch the article page
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        },
        timeout: 30000
      });

      const $ = cheerio.load(response.data);

      // Extract title
      const title = $('h1').first().text().trim() || 
                   $('title').text().trim() ||
                   $('meta[property="og:title"]').attr('content') ||
                   'Article';

      // Extract main content text
      // Try common article selectors (Elle.com specific + general)
      let text = '';
      const articleSelectors = [
        'article',
        '[role="article"]',
        '.article-content',
        '.post-content',
        '.entry-content',
        'main article',
        'main .content',
        '.article-body',
        '.article-text',
        '[data-module="ArticleBody"]', // Elle.com specific
        '.article__body' // Elle.com specific
      ];

      for (const selector of articleSelectors) {
        const article = $(selector).first();
        if (article.length > 0) {
          // Remove unwanted elements (ads, social, etc.)
          article.find('script, style, .ad, .social, .newsletter, .related').remove();
          
          // Get all paragraphs and other text elements
          const paragraphs = article.find('p, h2, h3, blockquote')
            .map((i, el) => {
              const $el = $(el);
              // Skip if it's a heading that's too short
              if (el.tagName.match(/^h[2-6]$/i) && $el.text().trim().length < 10) {
                return null;
              }
              return $el.text().trim();
            })
            .get()
            .filter(t => t && t.length > 20) // Filter out short paragraphs
            .filter(t => !t.match(/^(Subscribe|Follow|Share|Newsletter)/i)); // Filter out UI text
          
          text = paragraphs.join('\n\n');
          if (text.length > 100) break; // Got good content
        }
      }

      // Fallback: get all paragraphs from body
      if (!text || text.length < 100) {
        $('body').find('script, style, .ad, .social, nav, header, footer').remove();
        text = $('body p, body h2, body h3')
          .map((i, el) => $(el).text().trim())
          .get()
          .filter(t => t.length > 20)
          .filter(t => !t.match(/^(Subscribe|Follow|Share|Newsletter|Cookie|Privacy)/i))
          .slice(0, 15) // Limit to first 15 paragraphs
          .join('\n\n');
      }

      // Extract images
      const images = [];
      
      // Try to get hero image first
      const heroImage = $('meta[property="og:image"]').attr('content') ||
                       $('img').first().attr('src') ||
                       $('img').first().attr('data-src');

      if (heroImage && this.isValidImageUrl(heroImage)) {
        images.push(this.normalizeImageUrl(heroImage, url));
      }

      // Get all images from article body (hero already added)
      $('article img, [role="article"] img, .article-content img, .post-content img, .article__body img, [data-module="ArticleBody"] img')
        .each((i, el) => {
          const imgSrc = $(el).attr('src') || $(el).attr('data-src') || $(el).attr('data-lazy-src');
          if (imgSrc && this.isValidImageUrl(imgSrc)) {
            const normalizedUrl = this.normalizeImageUrl(imgSrc, url);
            if (!images.includes(normalizedUrl)) {
              images.push(normalizedUrl);
            }
          }
        });

      // If we don't have enough images, get any images from the page (max 30 total)
      if (images.length < 5) {
        $('img').each((i, el) => {
          if (images.length >= 30) return false;
          const imgSrc = $(el).attr('src') || $(el).attr('data-src');
          if (imgSrc && this.isValidImageUrl(imgSrc)) {
            const normalizedUrl = this.normalizeImageUrl(imgSrc, url);
            if (!images.includes(normalizedUrl)) {
              images.push(normalizedUrl);
            }
          }
        });
      }

      return {
        title: title.substring(0, 200),
        text: text.substring(0, 15000), // Full body text for captions
        images: images.slice(0, 30) // All article images, up to 30
      };

    } catch (error) {
      console.error('Article scraping error:', error);
      throw new Error(`Failed to scrape article: ${error.message}`);
    }
  }

  async downloadImages(imageUrls, destDir) {
    const paths = [];
    
    await fs.mkdir(destDir, { recursive: true });

    for (let i = 0; i < imageUrls.length; i++) {
      try {
        const imageUrl = imageUrls[i];
        const response = await axios({
          url: imageUrl,
          method: 'GET',
          responseType: 'arraybuffer',
          timeout: 30000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });
        
        const ext = this.getImageExtension(imageUrl);
        const filename = `image-${i}${ext}`;
        const filepath = path.join(destDir, filename);
        await fs.writeFile(filepath, response.data);
        paths.push(filepath);
      } catch (error) {
        console.warn(`Failed to download image ${i}:`, error.message);
        // Continue with other images
      }
    }
    
    return paths;
  }

  /** Filter out tracking pixels, icons, and tiny images by URL pattern */
  isLikelyTrackingOrTiny(url) {
    if (!url) return true;
    const lower = url.toLowerCase();
    const skip = /(pixel|tracking|1x1|spacer|transparent\.gif|blank\.gif|pixel\.gif|beacon|analytics|favicon|icon\/\d+x\d+|avatar\/default)/;
    return skip.test(lower) || /\d+x\d+\.(jpg|png|gif)/.test(lower);
  }

  isValidImageUrl(url) {
    if (!url) return false;
    if (this.isLikelyTrackingOrTiny(url)) return false;
    const lowerUrl = url.toLowerCase();
    return lowerUrl.includes('http') &&
           (lowerUrl.includes('.jpg') ||
            lowerUrl.includes('.jpeg') ||
            lowerUrl.includes('.png') ||
            lowerUrl.includes('.webp') ||
            lowerUrl.includes('image'));
  }

  normalizeImageUrl(url, baseUrl) {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    if (url.startsWith('//')) {
      return `https:${url}`;
    }
    if (url.startsWith('/')) {
      const urlObj = new URL(baseUrl);
      return `${urlObj.protocol}//${urlObj.host}${url}`;
    }
    const urlObj = new URL(baseUrl);
    return `${urlObj.protocol}//${urlObj.host}/${url}`;
  }

  getImageExtension(url) {
    const match = url.match(/\.(jpg|jpeg|png|webp)/i);
    return match ? match[0] : '.jpg';
  }
}
