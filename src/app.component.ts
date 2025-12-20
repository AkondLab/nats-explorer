
import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { NatsService } from './services/nats.service';
import { TreeStore } from './services/tree.store';
import { TreeNodeComponent } from './components/tree-node.component';
import { MessageInspectorComponent } from './components/message-inspector.component';
import { ConfigDialogComponent } from './components/config-dialog.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, TreeNodeComponent, MessageInspectorComponent, ConfigDialogComponent, DecimalPipe],
  templateUrl: './app.component.html'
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
