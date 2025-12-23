
import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NatsService } from '../services/nats.service';
import { TreeStore } from '../services/tree.store';

@Component({
  selector: 'app-config-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div class="bg-slate-800 rounded-xl shadow-2xl border border-slate-700 max-w-md w-full overflow-hidden">
        
        <div class="p-6">
          <h2 class="text-2xl font-bold text-white mb-2">Connect to NATS</h2>
          <p class="text-slate-400 text-sm mb-6">Enter your NATS WebSocket URL to begin exploring subjects.</p>
          
          <!-- URL Input -->
          <div class="mb-4">
            <label class="block text-xs font-semibold text-slate-300 uppercase mb-1">Server URL (WebSocket)</label>
            <input 
              type="text" 
              [ngModel]="url()"
              (ngModelChange)="updateUrl($event)"
              placeholder="ws://nats.oca.lan:9222"
              class="w-full bg-slate-900 border border-slate-700 rounded p-3 text-white focus:outline-none focus:border-blue-500 transition-colors font-mono"
            >
            
            <!-- Protocol Helper/Warning -->
            @if (showMixedContentWarning()) {
               <p class="text-[10px] text-yellow-500 mt-1 flex items-start gap-1">
                <i class="fa-solid fa-triangle-exclamation mt-0.5"></i> 
                <span>
                  Warning: <code>ws://</code> on HTTPS may be blocked by your browser. 
                  Use <code>wss://</code> or allow "Insecure Content" in site settings.
                </span>
              </p>
            } @else {
              <p class="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
                <i class="fa-solid fa-lock text-[10px]"></i> 
                <span>Use <code>wss://</code> for secure connection.</span>
              </p>
            }
          </div>

          <!-- Options -->
          <div class="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label class="block text-xs font-semibold text-slate-300 uppercase mb-1">Initial Expand Level</label>
              <input 
                type="number" 
                [(ngModel)]="expandLevel"
                class="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-blue-500 font-mono"
              >
            </div>
             <div>
              <label class="block text-xs font-semibold text-slate-300 uppercase mb-1">Exclude (Comma sep)</label>
              <input 
                type="text" 
                [(ngModel)]="excludeStr"
                placeholder="_INBOX, $SYS"
                class="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-blue-500 font-mono"
              >
            </div>
          </div>

          <!-- Rate Window Config -->
          <div class="mb-6">
            <div class="flex justify-between items-baseline mb-1">
              <label class="block text-xs font-semibold text-slate-300 uppercase">Rate Window (Smoothing)</label>
              <span class="text-xs text-blue-400 font-mono">{{ rateWindow() }}s</span>
            </div>
            <input 
              type="range" 
              min="1" max="30" step="1"
              [(ngModel)]="rateWindow"
              class="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
            >
            <p class="text-[10px] text-slate-500 mt-1">
              {{ rateWindow() === 1 ? 'Instant (1s delta)' : 'Smoothed Average over ' + rateWindow() + 's' }}
            </p>
          </div>
          
          <!-- Error -->
          @if (natsService.connectionError(); as error) {
            <div class="mb-4 p-3 bg-red-900/40 border border-red-700 rounded text-red-100 text-xs flex flex-col items-start">
              <div class="flex items-center font-bold mb-1 text-red-200">
                 <i class="fa-solid fa-circle-exclamation mr-2"></i> Connection Failed
              </div>
              <span class="break-words w-full">{{ error }}</span>
              
              @if (error.includes('Security Block') || error.includes('Browser refused')) {
                <div class="mt-2 pt-2 border-t border-red-800/50 w-full text-red-300">
                  <strong>Fix:</strong> Click the "Not Secure" or "Lock" icon in browser address bar -> Site Settings -> Allow Insecure Content. Then Reload.
                </div>
              }
            </div>
          }

          <!-- Actions -->
          <div class="flex flex-col gap-3">
             <button 
              (click)="connect()"
              [disabled]="isConnecting()"
              class="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              @if (isConnecting()) {
                <i class="fa-solid fa-circle-notch fa-spin mr-2"></i> Connecting...
              } @else {
                <i class="fa-solid fa-plug mr-2"></i> Connect
              }
            </button>
            
            <div class="relative flex py-2 items-center">
                <div class="flex-grow border-t border-slate-700"></div>
                <span class="flex-shrink mx-4 text-slate-500 text-xs">OR</span>
                <div class="flex-grow border-t border-slate-700"></div>
            </div>

            <button 
              (click)="simulate()"
              class="w-full bg-slate-700 hover:bg-slate-600 text-slate-200 font-medium py-2 rounded transition-colors border border-slate-600"
            >
              <i class="fa-solid fa-flask mr-2"></i> Try Demo Mode
            </button>
          </div>
        </div>

        <div class="p-4 bg-slate-900/50 border-t border-slate-700 text-center">
            <a href="https://akond.space" target="_blank" class="inline-block" title="Powered by Akond Astro">
                <img src="assets/akondastro_logo_bright.svg" alt="Akond Astro Logo" class="h-6 mx-auto opacity-50 hover:opacity-100 transition-opacity">
            </a>
        </div>

      </div>
    </div>
  `
})
export class ConfigDialogComponent {
  natsService = inject(NatsService);
  treeStore = inject(TreeStore);

  url = signal('ws://nats.oca.lan:9222'); 
  expandLevel = signal(2);
  excludeStr = signal('$SYS, _INBOX');
  rateWindow = signal(5); 
  
  isConnecting = signal(false);

  showMixedContentWarning = computed(() => {
    return window.location.protocol === 'https:' && this.url().trim().toLowerCase().startsWith('ws:');
  });

  updateUrl(val: string) {
    this.url.set(val);
    this.natsService.connectionError.set(null); 
  }

  async connect() {
    this.applySettings();
    this.isConnecting.set(true);
    try {
      await this.natsService.connect(this.url());
    } catch (e) {
       // handled in service
    } finally {
      this.isConnecting.set(false);
    }
  }

  simulate() {
    this.applySettings();
    this.natsService.startSimulation();
  }

  private applySettings() {
    this.treeStore.initialExpandLevel.set(this.expandLevel());
    const ex = this.excludeStr().split(',').map(s => s.trim()).filter(s => !!s);
    this.treeStore.excludedSubjects.set(ex);
    this.treeStore.rateWindowSize.set(this.rateWindow());
  }
}
