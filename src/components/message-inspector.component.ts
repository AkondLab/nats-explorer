
import { Component, inject, computed } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { TreeStore } from '../services/tree.store';

@Component({
  selector: 'app-message-inspector',
  standalone: true,
  imports: [CommonModule, DatePipe, DecimalPipe],
  template: `
    <div class="h-full flex flex-col bg-slate-900 border-l border-slate-700">
      <div class="p-4 border-b border-slate-700 bg-slate-800">
        <h2 class="text-lg font-semibold text-white flex items-center">
          <i class="fa-solid fa-circle-info mr-2 text-blue-400"></i>
          Inspector
        </h2>
      </div>

      @if (selectedNode(); as node) {
        <div class="flex-1 overflow-auto p-4 space-y-6">
          
          <!-- Header Info -->
          <div class="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
            <div class="text-xs text-slate-400 uppercase tracking-wider mb-1">Subject</div>
            <div class="text-xl font-mono text-green-400 break-all">{{ node.fullSubject }}</div>
            
            <div class="grid grid-cols-2 gap-4 mt-4">
              <div>
                <div class="text-xs text-slate-400">Total Messages</div>
                <div class="text-lg text-white font-mono">{{ node.msgCount() | number }}</div>
              </div>
              <div>
                <div class="text-xs text-slate-400">Rate</div>
                <div class="text-lg text-white font-mono" 
                     [class.text-green-400]="node.msgRate() < 10"
                     [class.text-yellow-400]="node.msgRate() >= 10 && node.msgRate() < 50"
                     [class.text-red-400]="node.msgRate() >= 50"
                >
                  {{ node.msgRate() | number:'1.0-2' }} msg/s
                </div>
              </div>
              <div>
                <div class="text-xs text-slate-400">Last Seen</div>
                <div class="text-sm text-white font-mono">
                  {{ node.lastMsgTime() | date:'mediumTime' }}
                  <span class="text-slate-500 text-xs">({{ lastSeenRelative() }})</span>
                </div>
              </div>
              <div>
                <div class="text-xs text-slate-400">Type</div>
                <div class="text-sm text-white font-mono">
                  {{ node.isLeaf ? 'Leaf' : 'Container' }}
                </div>
              </div>
            </div>
          </div>

          <!-- Payload -->
          <div class="flex flex-col h-full min-h-[300px]">
            <div class="flex justify-between items-center mb-2">
              <span class="text-xs text-slate-400 uppercase tracking-wider">Last Message Payload</span>
              <button class="text-xs bg-slate-700 hover:bg-slate-600 px-2 py-1 rounded text-white" (click)="refresh()">
                <i class="fa-solid fa-rotate mr-1"></i> Refresh
              </button>
            </div>
            
            <div class="flex-1 bg-slate-950 rounded-lg border border-slate-800 p-4 font-mono text-xs overflow-auto text-slate-300 shadow-inner">
              @if (node.lastPayload) {
                <pre>{{ node.lastPayload | json }}</pre>
              } @else {
                <div class="flex items-center justify-center h-full text-slate-600 italic">
                  No payload captured for this specific node.
                  <br>
                  (Aggregates don't show payload)
                </div>
              }
            </div>
          </div>

        </div>
      } @else {
        <div class="flex-1 flex flex-col items-center justify-center text-slate-500">
          <i class="fa-solid fa-arrow-left text-3xl mb-4 opacity-50"></i>
          <p>Select a subject from the tree to inspect details.</p>
        </div>
      }
    </div>
  `
})
export class MessageInspectorComponent {
  treeStore = inject(TreeStore);
  selectedNode = this.treeStore.selectedNode;

  lastSeenRelative = computed(() => {
    const node = this.selectedNode();
    if (!node) return '';
    const time = node.lastMsgTime();
    if (!time) return '';
    
    // Use stable store.now()
    const now = this.treeStore.now();
    const diff = Math.max(0, Math.floor((now - time) / 1000));
    
    if (diff < 60) return diff + 's ago';
    return Math.floor(diff / 60) + 'm ago';
  });

  refresh() {
    // In a real app this might fetch the latest from a stream
    // Here we just force change detection visually or re-read the signal
    // The signal binding updates automatically, but the user might want to feel in control
  }
}
