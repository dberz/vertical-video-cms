# Installing FFmpeg on macOS

FFmpeg is required for the AI video generator to work. Here are several ways to install it:

## Option 1: Install Homebrew (Recommended)

**Step 1: Install Homebrew**
Open Terminal and run:
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

Follow the prompts. You may need to enter your password.

**Step 2: Add Homebrew to PATH (if needed)**
After installation, you may need to add Homebrew to your PATH. The installer will tell you the exact commands, but typically:
```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zshrc
eval "$(/opt/homebrew/bin/brew shellenv)"
```

**Step 3: Install FFmpeg**
```bash
brew install ffmpeg
```

**Step 4: Verify Installation**
```bash
ffmpeg -version
```

## Option 2: Download FFmpeg Binary Directly

If you don't want to install Homebrew, you can download FFmpeg directly:

1. **Download FFmpeg for macOS:**
   - Go to: https://evermeet.cx/ffmpeg/
   - Download the latest `ffmpeg` and `ffprobe` files
   - Or use: https://ffmpeg.org/download.html#build-mac

2. **Place in a directory in your PATH:**
   ```bash
   # Create a bin directory in your home folder
   mkdir -p ~/bin
   
   # Move downloaded ffmpeg and ffprobe there
   mv ~/Downloads/ffmpeg ~/bin/
   mv ~/Downloads/ffprobe ~/bin/
   
   # Make them executable
   chmod +x ~/bin/ffmpeg ~/bin/ffprobe
   
   # Add to PATH (add this to ~/.zshrc)
   echo 'export PATH="$HOME/bin:$PATH"' >> ~/.zshrc
   source ~/.zshrc
   ```

## Option 3: Use MacPorts (if you have it)

```bash
sudo port install ffmpeg
```

## Option 4: Build from Source (Advanced)

If you need a specific version or configuration:
1. Download source from: https://ffmpeg.org/download.html
2. Follow build instructions for macOS

## Verify Installation

After installing, verify it works:
```bash
ffmpeg -version
ffprobe -version
```

You should see version information for both commands.

## Troubleshooting

**"Command not found" after installation:**
- Make sure FFmpeg is in your PATH
- Restart your terminal
- Check: `echo $PATH` to see if the FFmpeg directory is listed

**"Permission denied":**
- Make sure FFmpeg is executable: `chmod +x /path/to/ffmpeg`

**Still not working:**
- Try the full path: `/opt/homebrew/bin/ffmpeg` (if installed via Homebrew)
- Or: `~/bin/ffmpeg` (if you placed it manually)

## Quick Test

Once installed, test the AI video generator:
1. Go to `/cms/ai-generator`
2. Paste an article URL
3. Click "Generate Video"
4. It should work now!
