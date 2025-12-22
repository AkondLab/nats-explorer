
import { Component, Input, signal, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { TreeNode, TreeStore } from '../services/tree.store';

@Component({
  selector: 'app-tree-node',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, DecimalPipe],
  template: `
    <div class="select-none">
      <!-- Node Row -->
      <div 
        class="flex items-center group cursor-pointer py-0.5 px-2 hover:bg-slate-800 border-l-2 transition-colors duration-150"
        [class.bg-slate-800]="isSelected()"
        [class.border-blue-500]="isSelected()"
        [class.border-transparent]="!isSelected()"
        [class.flash-active]="isFlashing()"
        (click)="select(node)"
        [style.padding-left.rem]="depth * 1.0"
      >
        <!-- Expander Icon -->
        <div class="w-4 h-4 mr-1 flex items-center justify-center text-slate-400 hover:text-white" 
             (click)="toggleExpand($event)">
          @if (!node.isLeaf) {
            <i class="fa-solid" [class.fa-caret-down]="node.isExpanded()" [class.fa-caret-right]="!node.isExpanded()"></i>
          }
        </div>

        <!-- Name -->
        <div class="flex-1 font-mono text-sm truncate mr-2" [class.text-white]="isSelected()" [class.text-slate-300]="!isSelected()">
          {{ node.name }}
        </div>

        <!-- Heat Map / Rate -->
        @if (node.msgRate() > 0.1) {
          <div class="text-xs font-mono mr-3 px-1.5 rounded" [class]="rateColorClass()">
            {{ node.msgRate() | number:'1.0-1' }}/s
          </div>
        }

        <!-- Last Active Time (Relative) -->
        <div class="text-xs font-mono text-slate-500 w-16 text-right">
           {{ displayTimeSince() }}
        </div>
      </div>

      <!-- Children -->
      @if (node.isExpanded() && !node.isLeaf) {
        <div>
          @for (child of node.childrenArray(); track child.id) {
            <app-tree-node 
              [node]="child" 
              [depth]="depth + 1">
            </app-tree-node>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .rate-low { color: #4ade80; background: rgba(74, 222, 128, 0.1); } /* Green */
    .rate-med { color: #facc15; background: rgba(250, 204, 21, 0.1); } /* Yellow */
    .rate-high { color: #f87171; background: rgba(248, 113, 113, 0.1); } /* Red */
    .rate-ext { color: #a855f7; background: rgba(168, 85, 247, 0.1); font-weight: bold; } /* Purple */
  `]
})
export class TreeNodeComponent {
  @Input({ required: true }) node!: TreeNode;
  @Input() depth: number = 0;

  private treeStore = inject(TreeStore);
  
  // Computeds
  isSelected = computed(() => this.treeStore.selectedNode()?.id === this.node.id);
  
  // Flashing: Check if last message was within the last 300ms
  isFlashing = computed(() => {
     const last = this.node.lastMsgTime();
     if (last === 0) return false;
     const now = this.treeStore.now(); // Updates every 250ms
     return (now - last) < 300; 
  });

  // Use a computed to ensure stability within change detection cycles
  displayTimeSince = computed(() => {
    const last = this.node.lastMsgTime();
    const now = this.treeStore.now(); 
    
    if (last === 0) return '-';
    
    // Calculate diff using stable 'now'
    const diff = Math.max(0, now - last);
    
    if (diff < 1000) return 'now';
    if (diff < 60000) return Math.floor(diff/1000) + 's';
    return Math.floor(diff/60000) + 'm';
  });

  toggleExpand(e: Event) {
    e.stopPropagation();
    this.node.isExpanded.update(v => !v);
  }

  select(n: TreeNode) {
    this.treeStore.selectNode(n);
  }

  rateColorClass() {
    const r = this.node.msgRate();
    if (r > 100) return 'rate-ext';
    if (r > 50) return 'rate-high';
    if (r > 10) return 'rate-med';
    return 'rate-low';
  }
}
