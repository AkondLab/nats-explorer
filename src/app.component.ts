
import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { NatsService } from './services/nats.service';
import { TreeStore } from './services/tree.store';
import { TreeNodeComponent } from './components/tree-node.component';
import { MessageInspectorComponent } from './components/message-inspector.component';
import { ConfigDialogComponent } from './components/config-dialog.component';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, TreeNodeComponent, MessageInspectorComponent, ConfigDialogComponent, DecimalPipe],
  template: `
    <div class="h-screen w-screen flex flex-col bg-slate-900 text-white overflow-hidden font-sans">
      <!-- Header / Toolbar -->
      <header class="h-14 bg-slate-950 border-b border-slate-800 flex items-center px-4 justify-between shrink-0 shadow-sm z-10">
        <div class="flex items-center gap-3">
           <div class="w-8 h-8 rounded bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
             <i class="fa-solid fa-network-wired text-sm"></i>
           </div>
           <div>
             <h1 class="font-bold tracking-tight text-lg leading-none">NATS<span class="text-blue-400">Explorer</span></h1>
             <span class="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Realtime Inspector</span>
           </div>
        </div>
        
        @if (natsService.isConnected()) {
           <div class="flex items-center gap-6 text-xs font-mono">
             <div class="flex flex-col items-end">
               <span class="text-[10px] text-slate-500 uppercase font-bold">Total Msgs</span>
               <span class="text-green-400 text-lg leading-none">{{ treeStore.totalMsgs() | number }}</span>
             </div>
             <div class="h-8 w-px bg-slate-800"></div>
             <div class="flex flex-col items-end">
               <span class="text-[10px] text-slate-500 uppercase font-bold">Throughput</span>
               <span class="text-blue-400 text-lg leading-none">{{ treeStore.totalRate() | number:'1.0-0' }} <span class="text-xs text-slate-600">/s</span></span>
             </div>
             
             <div class="ml-4 pl-4 border-l border-slate-800">
               <button (click)="disconnect()" class="group flex items-center gap-2 px-3 py-1.5 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all">
                  <i class="fa-solid fa-power-off group-hover:scale-110 transition-transform"></i>
                  <span>Disconnect</span>
               </button>
             </div>
           </div>
        }
      </header>

      <!-- Main Content -->
      <main class="flex-1 flex overflow-hidden relative">
        <!-- Sidebar: Subject Tree -->
        <div class="w-1/3 min-w-[320px] max-w-[500px] border-r border-slate-700 flex flex-col bg-slate-900 z-0">
           <div class="p-3 bg-slate-900 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800 flex justify-between items-center">
             <span>Subject Hierarchy</span>
             <span class="bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded text-[10px]">{{ treeStore.rootNodes().length }} roots</span>
           </div>
           <div class="flex-1 overflow-y-auto overflow-x-hidden p-1 custom-scrollbar">
             @if (treeStore.rootNodes().length === 0) {
                <div class="flex flex-col items-center justify-center h-40 text-slate-600 gap-3 mt-10">
                   <i class="fa-solid fa-satellite-dish text-2xl opacity-20 animate-pulse"></i>
                   <span class="text-sm italic">Listening for messages...</span>
                </div>
             }
             @for (node of treeStore.rootNodes(); track node.id) {
                <app-tree-node [node]="node"></app-tree-node>
             }
           </div>
        </div>

        <!-- Main: Inspector -->
        <div class="flex-1 overflow-hidden bg-slate-950 relative flex flex-col z-0">
           <app-message-inspector class="h-full w-full"></app-message-inspector>
        </div>
      </main>

      <!-- Connection Dialog Overlay -->
      @if (!natsService.isConnected()) {
        <app-config-dialog></app-config-dialog>
      }
    </div>
  `
})
export class AppComponent implements OnInit {
  natsService = inject(NatsService);
  treeStore = inject(TreeStore);

  ngOnInit() {
    // Hook up the NATS service to the Tree Store
    this.natsService.setMessageCallback((subject, data, size) => {
      this.treeStore.addMessage(subject, data, size);
    });
  }

  disconnect() {
    this.natsService.disconnect();
    this.treeStore.reset();
  }
}
