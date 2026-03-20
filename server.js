import express from 'express';
import axios from 'axios';
import * as cheerio from 'cheerio';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper function to extract video URL from Sora page
async function extractVideoUrl(soraUrl) {
  try {
    // Get the page content
    const response = await axios.get(soraUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      timeout: 30000
    });

    const $ = cheerio.load(response.data);
    
    // Look for video element and its src
    let videoUrl = null;
    
    // Method 1: Check video tag
    $('video').each((i, elem) => {
      const src = $(elem).attr('src');
      if (src && src.includes('videos.openai.com')) {
        videoUrl = src;
        return false; // break
      }
      
      // Check source tags inside video
      $(elem).find('source').each((j, source) => {
        const src = $(source).attr('src');
        if (src && src.includes('videos.openai.com')) {
          videoUrl = src;
          return false; // break
        }
      });
      
      if (videoUrl) return false;
    });
    
    // Method 2: Look for script tags with video URLs
    if (!videoUrl) {
      const scripts = $('script').html();
      if (scripts) {
        const videoMatch = scripts.match(/https:\/\/videos\.openai\.com\/[^"'\s]+/);
        if (videoMatch) {
          videoUrl = videoMatch[0];
        }
      }
    }
    
    // Method 3: Look in meta tags
    if (!videoUrl) {
      $('meta').each((i, elem) => {
        const content = $(elem).attr('content');
        if (content && content.includes('videos.openai.com')) {
          videoUrl = content;
          return false;
        }
      });
    }
    
    if (videoUrl) {
      return videoUrl;
    }
    
    throw new Error('Could not extract video URL from the page');
  } catch (error) {
    throw new Error(`Failed to extract video URL: ${error.message}`);
  }
}

// Download endpoint
app.get('/download', async (req, res) => {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ error: 'URL parameter is required' });
  }

  // Validate that it's a Sora URL
  if (!url.includes('sora.chatgpt.com')) {
    return res.status(400).json({ error: 'Invalid URL. Please provide a valid Sora video URL.' });
  }

  try {
    console.log('Extracting video URL from:', url);
    const videoUrl = await extractVideoUrl(url);
    console.log('Extracted video URL:', videoUrl);

    if (!videoUrl) {
      return res.status(404).json({ error: 'Could not find video URL' });
    }

    // Download the video with proper headers based on real browser behavior
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Mobile Safari/537.36 Edg/146.0.0.0',
      'Referer': 'https://sora.chatgpt.com/',
      'Accept': '*/*',
      'Accept-Encoding': 'identity;q=1, *;q=0',
      'Accept-Language': 'en-US,en;q=0.9,pt-BR;q=0.8,pt;q=0.7',
      'Range': 'bytes=0-',
      'Sec-Fetch-Dest': 'video',
      'Sec-Fetch-Mode': 'no-cors',
      'Sec-Fetch-Site': 'cross-site',
      'DNT': '1',
      'Sec-Ch-Ua': '"Chromium";v="146", "Not-A.Brand";v="24", "Microsoft Edge";v="146"',
      'Sec-Ch-Ua-Mobile': '?1',
      'Sec-Ch-Ua-Platform': '"Android"',
      'Sec-Fetch-Storage-Access': 'active'
    };

    const response = await axios.get(videoUrl, {
      headers,
      responseType: 'stream',
      timeout: 60000
    });

    // Set response headers
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', 'attachment; filename="sora-video.mp4"');
    res.setHeader('Content-Length', response.headers['content-length'] || '');

    // Stream the video
    response.data.pipe(res);

    response.data.on('error', (err) => {
      console.error('Stream error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Error downloading video' });
      }
    });

  } catch (error) {
    console.error('Error:', error.message);
    
    if (!res.headersSent) {
      res.status(500).json({ 
        error: 'Failed to download video',
        details: error.message 
      });
    }
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Edersora server running at http://localhost:${PORT}`);
});
