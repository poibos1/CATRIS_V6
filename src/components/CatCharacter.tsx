import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export type CatState = 'idle' | 'serious' | 'happy' | 'cool' | 'shocked' | 'sad' | 'angry' | 'pushing' | 'boredom';

interface CatCharacterProps {
  state: CatState;
  className?: string;
}

const CatCharacter: React.FC<CatCharacterProps> = ({ state, className }) => {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [imageLoaded, setImageLoaded] = React.useState(false);
  const imgRef = React.useRef<HTMLImageElement | null>(null);

  // Sprite mapping (3x3 grid)
  const stateToIndex: Record<CatState, number> = {
    idle: 0,
    serious: 1,
    happy: 2,
    cool: 3,
    shocked: 4,
    sad: 5,
    angry: 6,
    pushing: 7,
    boredom: 8
  };

  const [processedImage, setProcessedImage] = React.useState<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    const img = new Image();
    img.src = '/audio/cat_sprites.png';
    img.onload = () => {
      imgRef.current = img;
      
      // Create offscreen canvas for chroma keying (green removal)
      const offCanvas = document.createElement('canvas');
      
      // Limit size if image is extremely large to prevent performance issues
      const MAX_SIZE = 2048;
      let width = img.width;
      let height = img.height;
      if (width > MAX_SIZE || height > MAX_SIZE) {
        const ratio = Math.min(MAX_SIZE / width, MAX_SIZE / height);
        width *= ratio;
        height *= ratio;
      }
      
      offCanvas.width = width;
      offCanvas.height = height;
      const offCtx = offCanvas.getContext('2d');
      if (offCtx) {
        offCtx.drawImage(img, 0, 0, width, height);
        const imageData = offCtx.getImageData(0, 0, offCanvas.width, offCanvas.height);
        const data = imageData.data;
        
        // Chroma keying: Remove green background
        // We look for pixels where Green is dominant
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          
          // Detection logic for green screen
          // Target: Bright green (#00FF00) and similar shades
          const isGreen = g > 140 && g > r * 1.4 && g > b * 1.4;
          const isPureGreen = g > 200 && r < 100 && b < 100;
          
          if (isGreen || isPureGreen) {
            data[i + 3] = 0; // Set alpha to 0 (transparent)
          }
        }
        offCtx.putImageData(imageData, 0, 0);
        setProcessedImage(offCanvas);
        setImageLoaded(true);
      }
      console.log('✅ Cat sprites loaded and chroma-keyed:', img.width, 'x', img.height);
    };
    img.onerror = () => {
      console.error('❌ Failed to load cat sprites from /audio/cat_sprites.png. Please ensure the file exists in the public directory.');
      setImageLoaded(false);
    };
  }, []);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (imageLoaded && processedImage) {
      const img = processedImage;
      const spriteWidth = img.width / 3;
      const spriteHeight = img.height / 3;
      const index = stateToIndex[state];
      const row = Math.floor(index / 3);
      const col = index % 3;

      ctx.imageSmoothingEnabled = false; // Keep pixel art sharp
      ctx.drawImage(
        img,
        Math.floor(col * spriteWidth), Math.floor(row * spriteHeight), Math.floor(spriteWidth), Math.floor(spriteHeight),
        0, 0, canvas.width, canvas.height
      );
    }
  }, [state, imageLoaded]);

  return (
    <div className={cn("relative flex flex-col items-center", className)}>
      <motion.div
        animate={{
          y: state === 'boredom' ? [0, 2, 0] : [0, -2, 0],
          scale: state === 'shocked' ? [1, 1.1, 1] : 1,
        }}
        transition={{
          duration: state === 'boredom' ? 4 : 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="relative w-32 h-32"
      >
        <canvas 
          ref={canvasRef} 
          width={256} 
          height={256} 
          className="w-full h-full drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]"
        />
      </motion.div>
    </div>
  );
};

export default CatCharacter;
