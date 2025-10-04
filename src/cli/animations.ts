import chalk from 'chalk';
import { CoinResult, CoinSide } from '../interfaces/game';
import { Configuration } from '../interfaces/storage';

export class CoinAnimator {
  private animationFrames: string[] = [
    '🪙',
    '⚪',
    '🟡',
    '⚪',
    '🪙',
    '⚪',
    '🟡',
    '⚪'
  ];

  private spinFrames: string[] = [
    '|',
    '/',
    '-',
    '\\',
    '|',
    '/',
    '-',
    '\\'
  ];

  constructor(private config: Configuration) {}

  async playFlipAnimation(result: CoinResult): Promise<void> {
    const speed = this.getAnimationSpeed();
    
    // Clear the line and hide cursor
    process.stdout.write('\x1B[?25l');
    
    console.log(chalk.yellow.bold('🪙 Flipping coin...'));
    console.log();
    
    // Spinning animation phase
    await this.playSpinAnimation(speed);
    
    // Flip animation phase
    await this.playFlipSequence(speed);
    
    // Final result reveal
    await this.revealResult(result);
    
    // Show cursor again
    process.stdout.write('\x1B[?25h');
  }

  private async playSpinAnimation(speed: number): Promise<void> {
    const iterations = 8;
    
    for (let i = 0; i < iterations; i++) {
      // Move cursor up one line and clear it
      process.stdout.write('\x1B[1A\x1B[2K');
      
      const frame = this.spinFrames[i % this.spinFrames.length];
      const coinFrame = this.animationFrames[i % this.animationFrames.length];
      
      process.stdout.write(chalk.cyan(`    ${frame} ${coinFrame} ${frame}    Spinning...\n`));
      
      await this.delay(speed);
    }
  }

  private async playFlipSequence(speed: number): Promise<void> {
    const flipSequence = [
      { coin: '🪙', text: 'Flipping...' },
      { coin: '⚪', text: 'In the air...' },
      { coin: '🟡', text: 'Spinning...' },
      { coin: '⚪', text: 'Coming down...' },
      { coin: '🪙', text: 'Almost there...' },
      { coin: '⚪', text: 'Landing...' },
      { coin: '🟡', text: 'Settling...' }
    ];

    for (const frame of flipSequence) {
      // Move cursor up one line and clear it
      process.stdout.write('\x1B[1A\x1B[2K');
      
      const bounceEffect = this.createBounceEffect();
      process.stdout.write(chalk.yellow(`${bounceEffect}${frame.coin}${bounceEffect}    ${frame.text}\n`));
      
      await this.delay(speed);
    }
  }

  private async revealResult(result: CoinResult): Promise<void> {
    // Clear the animation line
    process.stdout.write('\x1B[1A\x1B[2K');
    
    // Dramatic pause
    await this.delay(300);
    
    // Show result with color and emphasis
    const resultText = result.side === CoinSide.HEADS ? 
      this.config.customHeads || 'HEADS' : 
      this.config.customTails || 'TAILS';
    
    const resultColor = result.side === CoinSide.HEADS ? chalk.blue : chalk.red;
    const coinEmoji = result.side === CoinSide.HEADS ? '🔵' : '🔴';
    
    console.log(resultColor.bold(`    🎉 ${coinEmoji} ${resultText} ${coinEmoji} 🎉`));
    console.log();
    
    // Add some sparkle effects
    if (this.config.colorEnabled !== false) {
      console.log(chalk.gray('    ✨ ✨ ✨ ✨ ✨ ✨ ✨'));
      console.log();
    }
  }

  private createBounceEffect(): string {
    const effects = ['  ', ' ', '', ' ', '  '];
    const randomIndex = Math.floor(Math.random() * effects.length);
    return effects[randomIndex];
  }

  private getAnimationSpeed(): number {
    switch (this.config.animationSpeed) {
      case 'slow': return 200;
      case 'fast': return 50;
      case 'normal':
      default: return 100;
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Quick animation for simple flips
  async playQuickFlip(result: CoinResult): Promise<void> {
    const speed = this.getAnimationSpeed() / 2;
    
    process.stdout.write('\x1B[?25l');
    
    console.log(chalk.yellow('🪙 Flip!'));
    
    // Quick spin
    for (let i = 0; i < 4; i++) {
      process.stdout.write('\x1B[1A\x1B[2K');
      const frame = this.animationFrames[i % 4];
      process.stdout.write(chalk.cyan(`🪙 ${frame} Flipping...\n`));
      await this.delay(speed);
    }
    
    // Result
    await this.revealResult(result);
    
    process.stdout.write('\x1B[?25h');
  }

  // Static display for when animations are disabled
  displayStaticResult(result: CoinResult): void {
    const resultText = result.side === CoinSide.HEADS ? 
      this.config.customHeads || 'HEADS' : 
      this.config.customTails || 'TAILS';
    
    const resultColor = result.side === CoinSide.HEADS ? chalk.blue : chalk.red;
    const coinEmoji = result.side === CoinSide.HEADS ? '🔵' : '🔴';
    
    console.log(resultColor.bold(`Result: ${coinEmoji} ${resultText} ${coinEmoji}`));
    console.log();
  }
}

// Utility function to create animated loading text
export function createLoadingAnimation(text: string, duration: number = 2000): Promise<void> {
  return new Promise((resolve) => {
    const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    let frameIndex = 0;
    
    process.stdout.write('\x1B[?25l'); // Hide cursor
    
    const interval = setInterval(() => {
      process.stdout.write('\x1B[2K\r'); // Clear line and return to start
      process.stdout.write(chalk.cyan(`${frames[frameIndex]} ${text}`));
      frameIndex = (frameIndex + 1) % frames.length;
    }, 100);
    
    setTimeout(() => {
      clearInterval(interval);
      process.stdout.write('\x1B[2K\r'); // Clear line
      process.stdout.write('\x1B[?25h'); // Show cursor
      resolve();
    }, duration);
  });
}