
import { Injectable, signal, computed, WritableSignal, Signal } from '@angular/core';

export interface TreeNode {
  id: string; // unique ID for tracking
  name: string; // The segment (e.g., "bar")
  fullSubject: string; // The full path (e.g., "foo.bar")
  parent: TreeNode | null;
  children: Map<string, TreeNode>;
  childrenArray: WritableSignal<TreeNode[]>; // For UI iteration
  
  // Stats
  msgCount: WritableSignal<number>;
  msgRate: WritableSignal<number>; // msgs/sec
  lastMsgTime: WritableSignal<number>; // timestamp
  payloadSize: WritableSignal<number>; // total bytes
  
  // UI State
  isExpanded: WritableSignal<boolean>;
  isLeaf: boolean; // Has no children (dynamically updates if child added)
  lastPayload: any; // Most recent payload for this specific node (if it was a leaf target)
  
  // Internal for rate calc
  _prevCount: number;
}

@Injectable({
  providedIn: 'root'
})
export class TreeStore {
  // Config
  initialExpandLevel = signal(2);
  excludedSubjects = signal<string[]>([]);
  rateWindowSize = signal(1); // 1 = Instant (1s), 5 = Smooth (5s avg), etc.
  
  // Root of the tree
  rootNodes = signal<TreeNode[]>([]);
  private rootMap = new Map<string, TreeNode>();
  
  // Selection
  selectedNode = signal<TreeNode | null>(null);
  
  // Global stats
  totalMsgs = signal(0);
  totalRate = signal(0);
  
  // Time Reference (Stable for UI bindings)
  // Updating faster (250ms) to allow for flashing effects and smoother 'time ago' updates
  now = signal(Date.now());
  
  // Processing Buffer
  private messageQueue: Array<{subject: string, data: any, size: number, time: number}> = [];
  private processInterval: any;
  private rateInterval: any;
  private timeInterval: any;

  constructor() {
    // Process queue periodically to avoid UI blocking on high load
    // 100ms interval = 10 updates per second
    this.processInterval = setInterval(() => this.processQueue(), 100); 
    
    // Calculate rates every second
    this.rateInterval = setInterval(() => {
        this.calculateRates();
    }, 1000);

    // Update 'now' more frequently for UI (flashing, relative time)
    this.timeInterval = setInterval(() => {
        this.now.set(Date.now());
    }, 250);
  }

  reset() {
    this.rootMap.clear();
    this.rootNodes.set([]);
    this.selectedNode.set(null);
    this.totalMsgs.set(0);
    this.totalRate.set(0);
    this.messageQueue = [];
  }

  addMessage(subject: string, data: any, size: number) {
    // Limit queue size to prevent memory explosion if processing lags
    if (this.messageQueue.length < 10000) {
        this.messageQueue.push({ subject, data, size, time: Date.now() });
    }
  }

  private processQueue() {
    if (this.messageQueue.length === 0) return;

    // PERFORMANCE: Limit the number of messages processed per tick 
    // to prevent the UI thread from hanging ("freezing").
    // 2000 messages per 100ms = 20k msg/sec throughput capacity for UI updates.
    const BATCH_LIMIT = 2000;
    
    const count = Math.min(this.messageQueue.length, BATCH_LIMIT);
    const batch = this.messageQueue.splice(0, count);
    const exclusions = this.excludedSubjects();

    // Cache exclusion checks
    const hasExclusions = exclusions.length > 0;

    for (const msg of batch) {
      // Check exclusion
      if (hasExclusions && exclusions.some(ex => msg.subject.startsWith(ex))) continue;

      const segments = msg.subject.split('.');
      this.updatePath(segments, msg.data, msg.size, msg.time);
      this.totalMsgs.update(v => v + 1);
    }
  }

  private updatePath(segments: string[], data: any, size: number, time: number) {
    let currentMap = this.rootMap;
    let currentPath = '';
    let parent: TreeNode | null = null;
    let depth = 0;

    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      currentPath = currentPath ? `${currentPath}.${segment}` : segment;
      depth++;

      let node = currentMap.get(segment);

      if (!node) {
        // Create new node
        node = {
          id: currentPath,
          name: segment,
          fullSubject: currentPath,
          parent: parent,
          children: new Map(),
          childrenArray: signal([]),
          msgCount: signal(0),
          msgRate: signal(0),
          lastMsgTime: signal(0),
          payloadSize: signal(0),
          isExpanded: signal(depth < this.initialExpandLevel()),
          isLeaf: true, // assume leaf initially
          lastPayload: null,
          _prevCount: 0
        };
        
        currentMap.set(segment, node);
        
        // Update parent's children array/map
        if (parent) {
          parent.isLeaf = false;
          // We need to trigger the signal for the array to update the UI
          // Sorting: Alphabetical
          const sorted = Array.from(parent.children.values()).sort((a, b) => a.name.localeCompare(b.name));
          parent.childrenArray.set(sorted);
        } else {
          // It's a root node
          const sorted = Array.from(this.rootMap.values()).sort((a, b) => a.name.localeCompare(b.name));
          this.rootNodes.set(sorted);
        }
      }

      // Update Stats
      node.msgCount.update(c => c + 1);
      node.payloadSize.update(s => s + size);
      node.lastMsgTime.set(time);

      // If this is the exact target of the message
      if (i === segments.length - 1) {
        node.lastPayload = data;
      }

      parent = node;
      currentMap = node.children;
    }
  }

  private calculateRates() {
    try {
        const window = this.rateWindowSize();
        let rootRateSum = 0;
        
        const traverse = (nodes: TreeNode[]) => {
          for (const node of nodes) {
            const count = node.msgCount();
            const instantDiff = count - node._prevCount;
            node._prevCount = count;

            let newRate = instantDiff;
            
            if (window > 1) {
                // Formula: NewAvg = ((OldAvg * (Window - 1)) + CurrentSample) / Window
                // This smooths out the rate over 'window' seconds.
                const prevRate = node.msgRate();
                newRate = ((prevRate * (window - 1)) + instantDiff) / window;
            }

            // Signal equality check prevents unnecessary notifications if rate is stable 0
            node.msgRate.set(newRate);
            
            // Sum root rates for global throughput display
            if (node.parent === null) {
              rootRateSum += newRate;
            }

            if (node.children.size > 0) {
              traverse(node.childrenArray()); 
            }
          }
        };

        traverse(this.rootNodes());
        this.totalRate.set(rootRateSum);
    } catch (e) {
        console.warn('Error calculating rates', e);
    }
  }

  selectNode(node: TreeNode) {
    this.selectedNode.set(node);
  }
}
