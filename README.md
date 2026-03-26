# Reactive 3D Particle System

A real-time interactive 3D particle engine built using **JavaScript** and **Three.js**. It features an interactive physics simulation where particles react to your hand gestures using your webcam, powered by **MediaPipe Hand Tracking**.

## ✨ Features

- **Gesture Controlled Tension:** Open your hand to let the particles breathe, or close it into a fist to compress and energize the system.
- **Form Morphing:** Smoothly transition between multiple 3D forms:
  - Sphere
  - Saturn with Rings
  - Hearts
  - Geometric Flowers
  - Meditating Buddha
  - Exploding Fireworks
- **Real-time Color Picker:** Instantly apply a new glowing color aesthetic to the entire particle array.
- **Glassmorphic UI:** A clean, modern UI overlay using purely native CSS and HTML.
- **Picture-in-Picture Webcam:** Live, mirrored camera feed elegantly embedded corner-screen for real-time tracking feedback.

## 🚀 Quick Start

No build tools or backend dependencies are required! 

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/reactive-3d-particles.git
   cd reactive-3d-particles
   ```

2. **Run it locally:**
   Since it uses module scripts and local file reading paradigms via camera access, avoid opening it via `file://`. Instead, run a local development server.
   
   If you have Python installed:
   ```bash
   python -m http.server 3000
   ```
   Or if you have Node.js / NPX:
   ```bash
   npx serve .
   ```

3. **Open in Browser:**
   Navigate to `localhost:3000` (or the equivalent output of your local server) and **allow camera permissions**.

## 🛠 Tech Stack

- vanilla **HTML5**, **CSS3**, **JS**
- **Three.js** (WebGL 3D Rendering)
- **MediaPipe Hands** (Computer Vision & Gesture Recognition)
